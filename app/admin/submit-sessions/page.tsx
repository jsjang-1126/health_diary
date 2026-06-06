import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type SubmitSessionRow = {
  id: string;
  hospital_id: string;
  status: string;
  expires_at: string;
  submitted_at: string | null;
  viewed_at: string | null;
  created_at: string;
  hospitals: { name: string } | { name: string }[] | null;
};

type SubmittedDataRow = {
  session_id: string;
  created_at: string;
  expires_at: string;
};

const getHospitalName = (row: SubmitSessionRow) => {
  const hospital = Array.isArray(row.hospitals) ? row.hospitals[0] : row.hospitals;
  return hospital?.name ?? '병원 미확인';
};

export default async function AdminSubmitSessionsPage() {
  const supabase = createSupabaseServerClient();

  const [sessionsResult, submittedDataResult] = await Promise.all([
    supabase
      .from('submit_sessions')
      .select('id, hospital_id, status, expires_at, submitted_at, viewed_at, created_at, hospitals(name)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('submitted_health_data').select('session_id, created_at, expires_at'),
  ]);

  const sessions = (sessionsResult.data ?? []) as SubmitSessionRow[];
  const submittedBySession = ((submittedDataResult.data ?? []) as SubmittedDataRow[]).reduce<Record<string, SubmittedDataRow>>((acc, row) => {
    acc[row.session_id] = row;
    return acc;
  }, {});

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10 text-slate-900">
      <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">시스템 운영관리자 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">제출 세션 모니터링</h1>
            <p className="mt-3 max-w-3xl text-slate-600">
              병원별 QR 세션 상태와 임시 제출 데이터 생성 여부를 확인합니다. 제출된 건강기록 원문은 표시하지 않습니다.
            </p>
          </div>
          <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">
            관리자 홈
          </Link>
        </div>

        {sessionsResult.error ? (
          <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{sessionsResult.error.message}</p>
        ) : null}

        <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">병원</th>
                <th className="px-4 py-3 font-semibold">상태</th>
                <th className="px-4 py-3 font-semibold">임시 데이터</th>
                <th className="px-4 py-3 font-semibold">생성일</th>
                <th className="px-4 py-3 font-semibold">제출일</th>
                <th className="px-4 py-3 font-semibold">만료일</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sessions.map((session) => {
                const submitted = submittedBySession[session.id];

                return (
                  <tr key={session.id} className="bg-white align-top">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-950">{getHospitalName(session)}</p>
                      <p className="mt-1 break-all text-xs text-slate-400">{session.id}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-600">{session.status}</td>
                    <td className="px-4 py-4 text-slate-600">{submitted ? '있음' : '없음'}</td>
                    <td className="px-4 py-4 text-slate-600">{new Date(session.created_at).toLocaleString('ko-KR')}</td>
                    <td className="px-4 py-4 text-slate-600">{session.submitted_at ? new Date(session.submitted_at).toLocaleString('ko-KR') : '-'}</td>
                    <td className="px-4 py-4 text-slate-600">{new Date(session.expires_at).toLocaleString('ko-KR')}</td>
                  </tr>
                );
              })}
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    생성된 제출 세션이 없습니다.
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
