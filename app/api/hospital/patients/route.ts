import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getHospitalAuthContext } from '@/lib/supabase/hospitalAuth';

type PatientRow = {
  id: string;
  display_name: string;
  resident_birth_code: string | null;
  resident_gender_digit: string | null;
  phone: string | null;
  blood_type: string | null;
  primary_care_category: string | null;
  usage_status: string;
  last_seen_at: string | null;
  created_at: string;
};

type RegisteredHospitalRow = {
  id: string;
  patient_id: string;
  hospital_name: string;
  phone: string | null;
  road_address: string | null;
  lot_address: string | null;
  created_at: string;
};

type HospitalPatientLinkRow = {
  id: string;
  patient_id: string;
  relationship_status: string;
  care_category: string | null;
  display_label: string | null;
  memo: string | null;
  linked_at: string;
  unlinked_at: string | null;
  created_at: string;
};

const unique = (values: string[]) => [...new Set(values.filter(Boolean))];

const getPatientsById = async (supabase: SupabaseClient, patientIds: string[]) => {
  const ids = unique(patientIds);
  if (ids.length === 0) return {};

  const result = await supabase
    .from('patients')
    .select('id, display_name, resident_birth_code, resident_gender_digit, phone, blood_type, primary_care_category, usage_status, last_seen_at, created_at')
    .in('id', ids);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return ((result.data ?? []) as PatientRow[]).reduce<Record<string, PatientRow>>((acc, patient) => {
    acc[patient.id] = patient;
    return acc;
  }, {});
};

const toPatientSummary = (patient: PatientRow | undefined) => ({
  id: patient?.id ?? '',
  displayName: patient?.display_name ?? '환자',
  residentCode: patient?.resident_birth_code && patient.resident_gender_digit
    ? `${patient.resident_birth_code}-${patient.resident_gender_digit}●●●●●●`
    : '',
  phone: patient?.phone ?? '',
  bloodType: patient?.blood_type ?? '',
  primaryCareCategory: patient?.primary_care_category ?? '',
  usageStatus: patient?.usage_status ?? '',
  lastSeenAt: patient?.last_seen_at ?? null,
  createdAt: patient?.created_at ?? '',
});

export async function GET(request: Request) {
  const auth = await getHospitalAuthContext(request);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [registeredResult, linksResult] = await Promise.all([
      auth.supabase
        .from('patient_registered_hospitals')
        .select('id, patient_id, hospital_name, phone, road_address, lot_address, created_at')
        .eq('hospital_id', auth.hospitalId)
        .order('created_at', { ascending: false }),
      auth.supabase
        .from('hospital_patient_links')
        .select('id, patient_id, relationship_status, care_category, display_label, memo, linked_at, unlinked_at, created_at')
        .eq('hospital_id', auth.hospitalId)
        .order('linked_at', { ascending: false }),
    ]);

    if (registeredResult.error) {
      return NextResponse.json({ error: registeredResult.error.message }, { status: 500 });
    }

    if (linksResult.error) {
      return NextResponse.json({ error: linksResult.error.message }, { status: 500 });
    }

    const registeredRows = (registeredResult.data ?? []) as RegisteredHospitalRow[];
    const linkRows = (linksResult.data ?? []) as HospitalPatientLinkRow[];
    const patientsById = await getPatientsById(
      auth.supabase,
      [...registeredRows.map((row) => row.patient_id), ...linkRows.map((row) => row.patient_id)],
    );
    const linkedPatientIds = new Set(linkRows.map((link) => link.patient_id));

    const candidates = registeredRows
      .filter((row) => !linkedPatientIds.has(row.patient_id))
      .map((row) => ({
        registrationId: row.id,
        registeredHospitalName: row.hospital_name,
        registeredHospitalPhone: row.phone ?? '',
        registeredHospitalAddress: row.road_address ?? row.lot_address ?? '',
        registeredAt: row.created_at,
        patient: toPatientSummary(patientsById[row.patient_id]),
      }));

    const activePatients = linkRows
      .filter((link) => link.relationship_status === 'active')
      .map((link) => ({
        linkId: link.id,
        careCategory: link.care_category ?? '',
        displayLabel: link.display_label ?? '',
        memo: link.memo ?? '',
        linkedAt: link.linked_at,
        patient: toPatientSummary(patientsById[link.patient_id]),
      }));

    return NextResponse.json({
      hospitalId: auth.hospitalId,
      hospitalName: auth.hospitalName,
      candidates,
      activePatients,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '환자 목록을 불러오지 못했습니다.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getHospitalAuthContext(request);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const action = typeof body.action === 'string' ? body.action : '';
    const patientId = typeof body.patientId === 'string' ? body.patientId : '';

    if (!patientId) {
      return NextResponse.json({ error: 'patientId is required' }, { status: 400 });
    }

    if (action === 'confirm') {
      const patientResult = await auth.supabase
        .from('patients')
        .select('id, display_name, primary_care_category')
        .eq('id', patientId)
        .maybeSingle();

      if (patientResult.error) {
        return NextResponse.json({ error: patientResult.error.message }, { status: 500 });
      }

      if (!patientResult.data) {
        return NextResponse.json({ error: '환자를 찾을 수 없습니다.' }, { status: 404 });
      }

      const careCategory = typeof body.careCategory === 'string' && body.careCategory
        ? body.careCategory
        : patientResult.data.primary_care_category ?? 'GENERAL';
      const existingResult = await auth.supabase
        .from('hospital_patient_links')
        .select('id')
        .eq('hospital_id', auth.hospitalId)
        .eq('patient_id', patientId)
        .eq('care_category', careCategory)
        .maybeSingle();

      if (existingResult.error) {
        return NextResponse.json({ error: existingResult.error.message }, { status: 500 });
      }

      if (existingResult.data) {
        const updateResult = await auth.supabase
          .from('hospital_patient_links')
          .update({
            relationship_status: 'active',
            display_label: patientResult.data.display_name,
            linked_at: new Date().toISOString(),
            unlinked_at: null,
          })
          .eq('id', existingResult.data.id);

        if (updateResult.error) {
          return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
        }
      } else {
        const insertResult = await auth.supabase
          .from('hospital_patient_links')
          .insert({
            hospital_id: auth.hospitalId,
            patient_id: patientId,
            relationship_status: 'active',
            care_category: careCategory,
            display_label: patientResult.data.display_name,
          });

        if (insertResult.error) {
          return NextResponse.json({ error: insertResult.error.message }, { status: 500 });
        }
      }

      return NextResponse.json({ ok: true });
    }

    if (action === 'unlink') {
      const updateResult = await auth.supabase
        .from('hospital_patient_links')
        .update({
          relationship_status: 'inactive',
          unlinked_at: new Date().toISOString(),
        })
        .eq('hospital_id', auth.hospitalId)
        .eq('patient_id', patientId)
        .eq('relationship_status', 'active');

      if (updateResult.error) {
        return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: '지원하지 않는 작업입니다.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '환자 관리 작업 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
