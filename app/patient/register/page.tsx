import Link from 'next/link';
import PatientRegisterForm from '@/components/patient/PatientRegisterForm';
import type { ReferenceCodeRow } from '@/lib/admin/referenceCodes';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type PatientRow = {
  id: string;
  display_name: string;
  resident_birth_code: string | null;
  resident_gender_digit: string | null;
  phone: string | null;
  address: string | null;
  blood_type: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  primary_care_category: string | null;
  special_notes: string | null;
};

type PatientRegisteredHospitalRow = {
  patient_id: string;
  hospital_id: string | null;
  external_management_number: string | null;
  hospital_name: string;
  phone: string | null;
  road_address: string | null;
  lot_address: string | null;
  department_names: string | null;
  raw_hospital_data: Record<string, unknown> | null;
  hospitals: JoinedHospitalRow | JoinedHospitalRow[] | null;
};

type JoinedHospitalRow = {
  id: string;
  license_mgt_no: string | null;
  name: string;
  phone: string | null;
  road_address: string | null;
  lot_address: string | null;
  department_names: string | null;
  raw_license_data: Record<string, unknown> | null;
};

function getJoinedHospital(row: PatientRegisteredHospitalRow) {
  return Array.isArray(row.hospitals) ? row.hospitals[0] : row.hospitals;
}

export default async function PatientRegisterPage() {
  const supabase = createSupabaseServerClient();
  const careCategoriesResult = await supabase
    .from('reference_codes')
    .select('id, group_code, code, name, description, sort_order, status, metadata, created_at, updated_at')
    .eq('group_code', 'CARE_CATEGORY')
    .eq('status', 'active')
    .order('sort_order', { ascending: true });
  const systemHospitalsResult = await supabase
    .from('hospitals')
    .select('id, license_mgt_no, name, phone, road_address, lot_address, postal_code, business_status_name, business_status_code, detail_status_name, detail_status_code, license_date, medical_institution_type, business_type_name, doctor_count, bed_count, room_count, department_names, total_area, coordinate_x, coordinate_y, raw_license_data')
    .order('name', { ascending: true });
  const [patientsResult, registeredHospitalsResult] = await Promise.all([
    supabase
      .from('patients')
      .select('id, display_name, resident_birth_code, resident_gender_digit, phone, address, blood_type, height_cm, weight_kg, primary_care_category, special_notes, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('patient_registered_hospitals')
      .select(`
        patient_id,
        hospital_id,
        external_management_number,
        hospital_name,
        phone,
        road_address,
        lot_address,
        department_names,
        raw_hospital_data,
        hospitals (
          id,
          license_mgt_no,
          name,
          phone,
          road_address,
          lot_address,
          department_names,
          raw_license_data
        )
      `),
  ]);

  const systemHospitals = (systemHospitalsResult.data ?? []).map((hospital) => ({
    hospitalId: hospital.id,
    source: 'system' as const,
    managementNumber: hospital.license_mgt_no ?? hospital.id,
    name: hospital.name,
    roadAddress: hospital.road_address ?? '',
    lotAddress: hospital.lot_address ?? '',
    phone: hospital.phone ?? '',
    postalCode: hospital.postal_code ?? '',
    businessStatusName: hospital.business_status_name ?? '',
    businessStatusCode: hospital.business_status_code ?? '',
    detailStatusName: hospital.detail_status_name ?? '',
    detailStatusCode: hospital.detail_status_code ?? '',
    licenseDate: hospital.license_date ?? '',
    medicalInstitutionType: hospital.medical_institution_type ?? '',
    businessTypeName: hospital.business_type_name ?? '',
    doctorCount: hospital.doctor_count,
    bedCount: hospital.bed_count,
    roomCount: hospital.room_count,
    departmentNames: hospital.department_names ?? '',
    totalArea: hospital.total_area,
    x: hospital.coordinate_x ?? '',
    y: hospital.coordinate_y ?? '',
    raw: hospital.raw_license_data && typeof hospital.raw_license_data === 'object'
      ? hospital.raw_license_data as Record<string, unknown>
      : {},
  }));
  const registeredHospitals = (registeredHospitalsResult.data ?? []) as PatientRegisteredHospitalRow[];
  const registeredHospitalsByPatient = registeredHospitals.reduce<Record<string, PatientRegisteredHospitalRow[]>>((acc, hospital) => {
    const patientId = hospital.patient_id;
    acc[patientId] = [...(acc[patientId] ?? []), hospital];
    return acc;
  }, {});
  const registeredPatients = ((patientsResult.data ?? []) as PatientRow[]).map((patient) => ({
    id: patient.id,
    displayName: patient.display_name,
    residentBirthCode: patient.resident_birth_code ?? '',
    residentGenderDigit: patient.resident_gender_digit ?? '',
    phone: patient.phone ?? '',
    address: patient.address ?? '',
    bloodType: patient.blood_type ?? '',
    heightCm: patient.height_cm,
    weightKg: patient.weight_kg,
    primaryCareCategory: patient.primary_care_category ?? '',
    specialNotes: patient.special_notes ?? '',
    hospitals: (registeredHospitalsByPatient[patient.id] ?? []).map((hospital) => {
      const joinedHospital = getJoinedHospital(hospital);

      return {
        hospitalId: hospital.hospital_id ?? joinedHospital?.id ?? undefined,
        managementNumber: hospital.external_management_number ?? joinedHospital?.license_mgt_no ?? hospital.hospital_id ?? hospital.hospital_name,
        name: hospital.hospital_name || joinedHospital?.name || '병원',
        roadAddress: hospital.road_address ?? joinedHospital?.road_address ?? '',
        lotAddress: hospital.lot_address ?? joinedHospital?.lot_address ?? '',
        phone: hospital.phone ?? joinedHospital?.phone ?? '',
        departmentNames: hospital.department_names ?? joinedHospital?.department_names ?? '',
        raw: hospital.raw_hospital_data ?? joinedHospital?.raw_license_data ?? {},
      };
    }),
  }));

  return (
    <main className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">환자 모바일 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">환자 등록</h1>
            <p className="mt-3 text-slate-600">기본 인적사항, 관리 항목, 다니는 병원을 등록합니다.</p>
          </div>
          <Link href="/patient" className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-slate-500">
            환자 홈
          </Link>
        </div>

        {careCategoriesResult.error ? (
          <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
            관리 항목 기준정보를 불러오지 못했습니다. `sql/006_reference_codes.sql`이 적용되어 있는지 확인하세요.
          </p>
        ) : (
          <PatientRegisterForm
            careCategories={(careCategoriesResult.data ?? []) as ReferenceCodeRow[]}
            systemHospitals={systemHospitals}
            registeredPatients={registeredPatients}
          />
        )}
      </div>
    </main>
  );
}
