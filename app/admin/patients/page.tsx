import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type PatientRow = {
  id: string;
  display_name: string;
  birth_year: number | null;
  gender: string | null;
  phone: string | null;
  blood_type: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  usage_status: string;
  primary_care_category: string | null;
  last_seen_at: string | null;
  created_at: string;
};

type PatientLinkRow = {
  patient_id: string;
  relationship_status: string;
  care_category: string | null;
  hospitals: { name: string } | { name: string }[] | null;
};

type PatientRegisteredHospitalRow = {
  patient_id: string;
  hospital_name: string;
  road_address: string | null;
  lot_address: string | null;
};

const getHospitalName = (link: PatientLinkRow) => {
  const hospital = Array.isArray(link.hospitals) ? link.hospitals[0] : link.hospitals;
  return hospital?.name ?? '병원 미확인';
};

export default async function AdminPatientsPage() {
  const supabase = createSupabaseServerClient();

  const [patientsResult, linksResult, registeredHospitalsResult] = await Promise.all([
    supabase.from('patients').select('id, display_name, birth_year, gender, phone, blood_type, height_cm, weight_kg, usage_status, primary_care_category, last_seen_at, created_at').order('created_at', { ascending: false }),
    supabase.from('hospital_patient_links').select('patient_id, relationship_status, care_category, hospitals(name)'),
    supabase.from('patient_registered_hospitals').select('patient_id, hospital_name, road_address, lot_address'),
  ]);

  const patients = (patientsResult.data ?? []) as PatientRow[];
  const links = linksResult.error ? [] : ((linksResult.data ?? []) as PatientLinkRow[]);
  const registeredHospitals = registeredHospitalsResult.error ? [] : ((registeredHospitalsResult.data ?? []) as PatientRegisteredHospitalRow[]);
  const linksByPatient = links.reduce<Record<string, PatientLinkRow[]>>((acc, link) => {
    acc[link.patient_id] = [...(acc[link.patient_id] ?? []), link];
    return acc;
  }, {});
  const registeredHospitalsByPatient = registeredHospitals.reduce<Record<string, PatientRegisteredHospitalRow[]>>((acc, hospital) => {
    acc[hospital.patient_id] = [...(acc[hospital.patient_id] ?? []), hospital];
    return acc;
  }, {});

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10 text-slate-900">
      <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">시스템 운영관리자 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">환자 메타 관리</h1>
            <p className="mt-3 max-w-3xl text-slate-600">
              환자 등록 여부, 사용 상태, 병원 연결, 관리 항목을 확인합니다. 혈압/혈당 같은 건강기록 원본은 표시하지 않습니다.
            </p>
          </div>
          <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">
            관리자 홈
          </Link>
        </div>

        {patientsResult.error ? (
          <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            환자 등록 필드가 아직 적용되지 않았습니다. `sql/010_patient_registration.sql`을 Supabase에 적용하면 목록이 표시됩니다.
          </p>
        ) : null}

        <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">환자</th>
                <th className="px-4 py-3 font-semibold">상태</th>
                <th className="px-4 py-3 font-semibold">대표 관리 항목</th>
                <th className="px-4 py-3 font-semibold">등록 병원</th>
                <th className="px-4 py-3 font-semibold">최근 사용</th>
                <th className="px-4 py-3 font-semibold">등록일</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {patients.map((patient) => {
                const patientLinks = linksByPatient[patient.id] ?? [];
                const patientRegisteredHospitals = registeredHospitalsByPatient[patient.id] ?? [];

                return (
                  <tr key={patient.id} className="bg-white align-top">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-950">{patient.display_name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {patient.birth_year ? `${patient.birth_year}년생` : '출생연도 미입력'} · {patient.gender ?? '성별 미입력'}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">{patient.phone ?? '전화번호 없음'}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {patient.blood_type ?? '혈액형 없음'} · {patient.height_cm ? `${patient.height_cm}cm` : '키 없음'} · {patient.weight_kg ? `${patient.weight_kg}kg` : '체중 없음'}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-600">{patient.usage_status}</td>
                    <td className="px-4 py-4 text-slate-600">{patient.primary_care_category ?? '-'}</td>
                    <td className="px-4 py-4">
                      {patientRegisteredHospitals.length > 0 || patientLinks.length > 0 ? (
                        <div className="space-y-2">
                          {patientRegisteredHospitals.map((hospital, index) => (
                            <div key={`${patient.id}-registered-${index}`} className="text-slate-600">
                              <p>{hospital.hospital_name}</p>
                              <p className="text-xs text-slate-400">{hospital.road_address || hospital.lot_address || '-'}</p>
                            </div>
                          ))}
                          {patientLinks.map((link, index) => (
                            <div key={`${patient.id}-${index}`} className="text-slate-600">
                              <p>{getHospitalName(link)}</p>
                              <p className="text-xs text-slate-400">
                                {link.relationship_status} · {link.care_category ?? '관리 항목 미지정'}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">연결 없음</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-600">{patient.last_seen_at ? new Date(patient.last_seen_at).toLocaleDateString('ko-KR') : '-'}</td>
                    <td className="px-4 py-4 text-slate-600">{new Date(patient.created_at).toLocaleDateString('ko-KR')}</td>
                  </tr>
                );
              })}
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    등록된 환자 메타정보가 없습니다.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
