import { NextResponse } from 'next/server';
import { normalizeHospitalOpenDataItem } from '@/lib/hospital/openData';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type SelectedHospitalInput = Record<string, unknown>;

const digitsOnly = (value: unknown) => String(value ?? '').replace(/\D/g, '');

const nullableText = (value: unknown) => {
  const text = String(value ?? '').trim();
  return text || null;
};

const nullableNumber = (value: unknown) => {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
};

const getBirthYear = (birthCode: string, genderDigit: string) => {
  const year = Number(birthCode.slice(0, 2));
  if (!Number.isFinite(year)) return null;

  if (['1', '2', '5', '6'].includes(genderDigit)) return 1900 + year;
  if (['3', '4', '7', '8'].includes(genderDigit)) return 2000 + year;
  return null;
};

const getGender = (genderDigit: string) => {
  if (['1', '3', '5', '7'].includes(genderDigit)) return 'M';
  if (['2', '4', '6', '8'].includes(genderDigit)) return 'F';
  return '';
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const requestedPatientId = String(body.patientId ?? '').trim();
    const displayName = String(body.displayName ?? '').trim();
    const residentBirthCode = digitsOnly(body.residentBirthCode).slice(0, 6);
    const residentGenderDigit = digitsOnly(body.residentGenderDigit).slice(0, 1);
    const phone = digitsOnly(body.phone);
    const careCategoryCodes = Array.isArray(body.careCategoryCodes)
      ? body.careCategoryCodes.map((code: unknown) => String(code).trim()).filter(Boolean)
      : [];
    const selectedHospitals = Array.isArray(body.hospitals)
      ? (body.hospitals.filter((item: unknown) => item && typeof item === 'object') as SelectedHospitalInput[])
      : [];

    if (!displayName || residentBirthCode.length !== 6 || residentGenderDigit.length !== 1 || !phone) {
      return NextResponse.json({ error: '성명, 주민번호 입력값, 전화번호는 필수입니다.' }, { status: 400 });
    }

    const supabase = createSupabaseServerClient();
    let duplicateQuery = supabase
      .from('patients')
      .select('id', { count: 'exact', head: true })
      .eq('display_name', displayName)
      .eq('resident_birth_code', residentBirthCode)
      .eq('resident_gender_digit', residentGenderDigit)
      .eq('phone', phone);
    if (requestedPatientId) {
      duplicateQuery = duplicateQuery.neq('id', requestedPatientId);
    }
    const duplicateResult = await duplicateQuery;

    const patientPayload = {
      display_name: displayName,
      resident_birth_code: residentBirthCode,
      resident_gender_digit: residentGenderDigit,
      phone,
      birth_year: getBirthYear(residentBirthCode, residentGenderDigit),
      gender: getGender(residentGenderDigit),
      address: nullableText(body.address),
      blood_type: nullableText(body.bloodType),
      height_cm: nullableNumber(body.heightCm),
      weight_kg: nullableNumber(body.weightKg),
      usage_status: 'active',
      primary_care_category: careCategoryCodes[0] ?? null,
      special_notes: nullableText(body.specialNotes),
      memo: nullableText(body.memo),
      last_seen_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const patientResult = requestedPatientId
      ? await supabase
        .from('patients')
        .update(patientPayload)
        .eq('id', requestedPatientId)
        .select('id')
        .single()
      : await supabase
        .from('patients')
        .insert({
          ...patientPayload,
          registered_at: new Date().toISOString(),
        })
        .select('id')
        .single();

    if (patientResult.error || !patientResult.data) {
      return NextResponse.json(
        { error: patientResult.error?.message ?? '환자 등록에 실패했습니다.' },
        { status: 500 },
      );
    }

    const patientId = patientResult.data.id;

    if (!requestedPatientId && careCategoryCodes.length > 0) {
      const templateResult = await supabase
        .from('care_templates')
        .select('id, care_category')
        .in('care_category', careCategoryCodes)
        .eq('status', 'active')
        .eq('is_system_default', true);

      const defaultTemplateByCategory = new Map(
        (templateResult.data ?? []).map((template: { id: string; care_category: string }) => [template.care_category, template.id]),
      );

      const programResult = await supabase.from('patient_care_programs').insert(
        careCategoryCodes.map((careCategoryCode) => ({
          patient_id: patientId,
          care_template_id: defaultTemplateByCategory.get(careCategoryCode) ?? null,
          care_category: careCategoryCode,
          usage_status: 'active',
        })),
      ).select('id, care_category, care_template_id');

      if (!programResult.error && programResult.data) {
        const templateIds = programResult.data
          .map((program: { care_template_id: string | null }) => program.care_template_id)
          .filter((id: string | null): id is string => Boolean(id));

        if (templateIds.length > 0) {
          const templateItemsResult = await supabase
            .from('care_template_items')
            .select('care_template_id, record_item_code, item_label, value_type_code, unit_code, schedule_code, reference_range_code, is_required, default_enabled, default_include_in_submit, sort_order')
            .in('care_template_id', templateIds);

          if (!templateItemsResult.error && templateItemsResult.data) {
            const programByTemplateId = new Map(
              programResult.data
                .filter((program: { id: string; care_template_id: string | null }) => program.care_template_id)
                .map((program: { id: string; care_template_id: string | null }) => [program.care_template_id, program.id]),
            );

            const programItems = templateItemsResult.data.flatMap((item) => {
              const programId = programByTemplateId.get(item.care_template_id);
              if (!programId) return [];

              return [{
                patient_care_program_id: programId,
                record_item_code: item.record_item_code,
                item_label: item.item_label,
                value_type_code: item.value_type_code,
                unit_code: item.unit_code,
                schedule_code: item.schedule_code,
                reference_range_code: item.reference_range_code,
                is_required: item.is_required,
                enabled: item.default_enabled,
                include_in_submit: item.default_include_in_submit,
                sort_order: item.sort_order,
              }];
            });

            if (programItems.length > 0) {
              await supabase.from('patient_care_program_items').insert(programItems);
            }
          }
        }
      }
    }

    await supabase.from('patient_registered_hospitals').delete().eq('patient_id', patientId);

    if (selectedHospitals.length > 0) {
      await supabase.from('patient_registered_hospitals').insert(
        selectedHospitals.map((hospitalRaw) => {
          const hospital = normalizeHospitalOpenDataItem(hospitalRaw);
          const hospitalId = typeof hospitalRaw.hospitalId === 'string' ? hospitalRaw.hospitalId : null;
          return {
            patient_id: patientId,
            hospital_id: hospitalId,
            external_management_number: hospital.managementNumber || null,
            hospital_name: hospital.name,
            phone: hospital.phone || null,
            road_address: hospital.roadAddress || null,
            lot_address: hospital.lotAddress || null,
            department_names: hospital.departmentNames || null,
            raw_hospital_data: hospital.raw,
          };
        }).filter((hospital) => hospital.hospital_name),
      );
    }

    return NextResponse.json({
      patientId,
      mode: requestedPatientId ? 'updated' : 'created',
      duplicateWarning: (duplicateResult.count ?? 0) > 0,
      duplicateCount: duplicateResult.count ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '환자 등록 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
