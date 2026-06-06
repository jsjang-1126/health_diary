import { NextResponse } from 'next/server';
import { normalizeHospitalOpenDataItem } from '@/lib/hospital/openData';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const body = await request.json();
  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');
  const displayName = String(body.displayName ?? '').trim();
  const selectedHospitalRaw = body.hospital;

  if (!email || !password || !displayName || !selectedHospitalRaw || typeof selectedHospitalRaw !== 'object') {
    return NextResponse.json({ error: '병원 정보, 직원명, 이메일, 비밀번호가 필요합니다.' }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ error: '비밀번호는 6자 이상이어야 합니다.' }, { status: 400 });
  }

  const selectedHospital = normalizeHospitalOpenDataItem(selectedHospitalRaw as Record<string, unknown>);

  if (!selectedHospital.managementNumber || !selectedHospital.name) {
    return NextResponse.json({ error: '관리번호가 있는 병원 정보를 선택하세요.' }, { status: 400 });
  }

  const supabase = createSupabaseServerClient();

  const authResult = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      display_name: displayName,
      hospital_name: selectedHospital.name,
    },
  });

  if (authResult.error || !authResult.data.user) {
    return NextResponse.json(
      { error: authResult.error?.message ?? '병원 사용자 계정 생성에 실패했습니다.' },
      { status: 500 },
    );
  }

  const hospitalResult = await supabase
    .from('hospitals')
    .upsert(
      {
        license_mgt_no: selectedHospital.managementNumber,
        name: selectedHospital.name,
        phone: selectedHospital.phone || null,
        address: selectedHospital.roadAddress || selectedHospital.lotAddress || null,
        road_address: selectedHospital.roadAddress || null,
        lot_address: selectedHospital.lotAddress || null,
        postal_code: selectedHospital.postalCode || null,
        business_status_name: selectedHospital.businessStatusName || null,
        business_status_code: selectedHospital.businessStatusCode || null,
        detail_status_name: selectedHospital.detailStatusName || null,
        detail_status_code: selectedHospital.detailStatusCode || null,
        license_date: selectedHospital.licenseDate || null,
        medical_institution_type: selectedHospital.medicalInstitutionType || null,
        business_type_name: selectedHospital.businessTypeName || null,
        doctor_count: selectedHospital.doctorCount,
        bed_count: selectedHospital.bedCount,
        room_count: selectedHospital.roomCount,
        department_names: selectedHospital.departmentNames || null,
        total_area: selectedHospital.totalArea,
        coordinate_x: selectedHospital.x || null,
        coordinate_y: selectedHospital.y || null,
        raw_license_data: selectedHospital.raw,
      },
      { onConflict: 'license_mgt_no' },
    )
    .select('id, name')
    .single();

  if (hospitalResult.error || !hospitalResult.data) {
    await supabase.auth.admin.deleteUser(authResult.data.user.id);
    return NextResponse.json(
      { error: hospitalResult.error?.message ?? '병원 정보 저장에 실패했습니다.' },
      { status: 500 },
    );
  }

  const hospitalUserResult = await supabase
    .from('hospital_users')
    .insert({
      hospital_id: hospitalResult.data.id,
      user_id: authResult.data.user.id,
      role: 'admin',
      display_name: displayName,
    });

  if (hospitalUserResult.error) {
    await supabase.auth.admin.deleteUser(authResult.data.user.id);
    return NextResponse.json({ error: hospitalUserResult.error.message }, { status: 500 });
  }

  return NextResponse.json({
    hospitalId: hospitalResult.data.id,
    hospitalName: hospitalResult.data.name,
    userId: authResult.data.user.id,
  });
}
