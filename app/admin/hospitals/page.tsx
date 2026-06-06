import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type HospitalRow = {
  id: string;
  license_mgt_no: string | null;
  name: string;
  phone: string | null;
  address: string | null;
  business_status_name: string | null;
  medical_institution_type: string | null;
  department_names: string | null;
  created_at: string;
};

type HospitalUserRow = {
  hospital_id: string;
  user_id: string;
  role: string;
  display_name: string | null;
  created_at: string;
};

type HospitalPatientLinkRow = {
  hospital_id: string;
};

const countByHospital = (rows: Array<{ hospital_id: string }>) => {
  return rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.hospital_id] = (acc[row.hospital_id] ?? 0) + 1;
    return acc;
  }, {});
};

const groupByHospital = <T extends { hospital_id: string }>(rows: T[]) => {
  return rows.reduce<Record<string, T[]>>((acc, row) => {
    acc[row.hospital_id] = [...(acc[row.hospital_id] ?? []), row];
    return acc;
  }, {});
};

export default async function AdminHospitalsPage() {
  const supabase = createSupabaseServerClient();

  const [hospitalsResult, usersResult, linksResult] = await Promise.all([
    supabase.from('hospitals').select('id, license_mgt_no, name, phone, address, business_status_name, medical_institution_type, department_names, created_at').order('created_at', { ascending: false }),
    supabase.from('hospital_users').select('hospital_id, user_id, role, display_name, created_at').order('created_at', { ascending: true }),
    supabase.from('hospital_patient_links').select('hospital_id'),
  ]);

  const hospitals = (hospitalsResult.data ?? []) as HospitalRow[];
  const hospitalUsers = (usersResult.data ?? []) as HospitalUserRow[];
  const userCounts = countByHospital(hospitalUsers);
  const adminsByHospital = groupByHospital(hospitalUsers.filter((user) => user.role === 'admin'));
  const patientCounts = linksResult.error ? {} : countByHospital((linksResult.data ?? []) as HospitalPatientLinkRow[]);
  const authUsersResult = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const emailByUserId = authUsersResult.error ? {} : authUsersResult.data.users.reduce<Record<string, string>>((acc, user) => {
    acc[user.id] = user.email ?? '';
    return acc;
  }, {});

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10 text-slate-900">
      <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">시스템 운영관리자 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">병원 관리</h1>
            <p className="mt-3 text-slate-600">등록된 병원, 병원 관리자, 병원 사용자 수, 환자 메타 연결 수를 확인합니다.</p>
          </div>
          <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">
            관리자 홈
          </Link>
        </div>

        {hospitalsResult.error ? (
          <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{hospitalsResult.error.message}</p>
        ) : null}

        {linksResult.error ? (
          <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            환자 연결 테이블이 아직 적용되지 않았습니다. `sql/005_system_admin_registry.sql`을 Supabase에 적용하면 연결 수가 표시됩니다.
          </p>
        ) : null}

        {authUsersResult.error ? (
          <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            Auth 사용자 이메일을 불러오지 못했습니다. `SUPABASE_SERVICE_ROLE_KEY`가 Auth Admin API 권한을 가진 service role key인지 확인하세요.
          </p>
        ) : null}

        <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">병원명</th>
                <th className="px-4 py-3 font-semibold">상태</th>
                <th className="px-4 py-3 font-semibold">연락처</th>
                <th className="px-4 py-3 font-semibold">관리자</th>
                <th className="px-4 py-3 font-semibold">병원 사용자</th>
                <th className="px-4 py-3 font-semibold">연결 환자</th>
                <th className="px-4 py-3 font-semibold">등록일</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {hospitals.map((hospital) => (
                <tr key={hospital.id} className="bg-white align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-950">{hospital.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{hospital.address ?? '-'}</p>
                    <p className="mt-1 text-xs text-slate-400">관리번호: {hospital.license_mgt_no ?? '-'}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-600">{hospital.business_status_name ?? '-'}</td>
                  <td className="px-4 py-4 text-slate-600">{hospital.phone ?? '-'}</td>
                  <td className="px-4 py-4 text-slate-600">
                    {(adminsByHospital[hospital.id] ?? []).length > 0 ? (
                      <div className="space-y-3">
                        {(adminsByHospital[hospital.id] ?? []).map((admin) => (
                          <div key={admin.user_id}>
                            <p className="font-semibold text-slate-800">{admin.display_name ?? '관리자'}</p>
                            <p className="mt-1 break-all text-xs text-slate-500">
                              {emailByUserId[admin.user_id] || '이메일 조회 권한 필요'}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400">미등록</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-slate-600">{userCounts[hospital.id] ?? 0}</td>
                  <td className="px-4 py-4 text-slate-600">{patientCounts[hospital.id] ?? 0}</td>
                  <td className="px-4 py-4 text-slate-600">{new Date(hospital.created_at).toLocaleDateString('ko-KR')}</td>
                </tr>
              ))}
              {hospitals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    등록된 병원이 없습니다.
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
