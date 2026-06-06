'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { summarizeRecords } from '@/lib/health/summary';
import type { HealthRecord } from '@/lib/health/types';
import dynamic from 'next/dynamic';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

const HealthCharts = dynamic(() => import('@/components/charts/HealthCharts'), { ssr: false });

type SessionInfo = {
  sessionId: string;
  hospitalId: string;
  hospitalName: string;
  expiresAt: string;
  token: string;
  submitUrl: string;
};

type SubmittedData = {
  id: string;
  session_id: string;
  hospital_id: string;
  submit_options: Record<string, unknown> | null;
  records: unknown;
  patient_summary: unknown;
  summary: unknown;
  created_at: string;
};

export default function HospitalReceivePage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [accessToken, setAccessToken] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [sessionStatus, setSessionStatus] = useState<string>('');
  const [submittedData, setSubmittedData] = useState<SubmittedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const statusBadge = useMemo(() => {
    if (!sessionStatus) return '대기 전';
    if (sessionStatus === 'waiting') return '대기 중';
    if (sessionStatus === 'submitted') return '제출 완료';
    return sessionStatus;
  }, [sessionStatus]);

  const submittedRecords = useMemo(() => {
    return Array.isArray(submittedData?.records) ? (submittedData.records as HealthRecord[]) : [];
  }, [submittedData]);

  const authHeaders = useMemo(() => {
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  }, [accessToken]);

  const createSession = async () => {
    if (!accessToken) {
      router.replace('/hospital/login?next=/hospital/receive');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/hospital/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? '세션 생성에 실패했습니다.');
      }
      setSessionInfo(data);
      setSessionStatus('waiting');
      setSubmittedData(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionStatus = async (sessionId: string) => {
    if (!accessToken) return;

    try {
      const response = await fetch(`/api/hospital/session-status?session_id=${sessionId}`, {
        headers: authHeaders,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? '상태 조회에 실패했습니다.');
      }
      setSessionStatus(data.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : '상태 조회 오류');
    }
  };

  const fetchSubmittedData = async (sessionId: string) => {
    if (!accessToken) return;

    try {
      const response = await fetch(`/api/hospital/submitted-data?session_id=${sessionId}`, {
        headers: authHeaders,
      });
      const data = await response.json();
      if (!response.ok) {
        return;
      }
      setSubmittedData(data);
    } catch {
      // ignore
    }
  };

  const logout = async () => {
    if (!supabase) {
      router.replace('/hospital/login');
      return;
    }

    await supabase.auth.signOut();
    router.replace('/hospital/login');
  };

  useEffect(() => {
    if (!supabase) {
      setError('Supabase 공개 환경변수 설정이 필요합니다. NEXT_PUBLIC_SUPABASE_ANON_KEY를 확인하세요.');
      setAuthLoading(false);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      const session = data.session;
      if (!session) {
        router.replace('/hospital/login?next=/hospital/receive');
        return;
      }
      setAccessToken(session.access_token);
      setUserEmail(session.user.email ?? '');
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace('/hospital/login?next=/hospital/receive');
        return;
      }
      setAccessToken(session.access_token);
      setUserEmail(session.user.email ?? '');
      setAuthLoading(false);
    });

    return () => listener.subscription.unsubscribe();
  }, [router, supabase]);

  useEffect(() => {
    if (!sessionInfo) return;
    const interval = setInterval(() => {
      void fetchSessionStatus(sessionInfo.sessionId);
      if (sessionInfo.sessionId && sessionStatus === 'submitted') {
        void fetchSubmittedData(sessionInfo.sessionId);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [authHeaders, accessToken, sessionInfo, sessionStatus]);

  useEffect(() => {
    if (!sessionInfo) return;
    void fetchSessionStatus(sessionInfo.sessionId);
  }, [accessToken, authHeaders, sessionInfo]);

  if (authLoading) {
    return (
      <main className="min-h-screen bg-slate-100 px-8 py-10">
        <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-slate-600">병원 로그인 상태를 확인하고 있습니다.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10">
      <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-500">병원 PC 화면</p>
            <h1 className="text-3xl font-semibold text-slate-950">환자 기록 받기</h1>
            <p className="text-slate-600">병원 직원이 환자 QR 제출 세션을 생성하고, 제출된 자료를 확인합니다.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-xl bg-slate-100 px-3 py-2 text-slate-600">{userEmail}</span>
            <Link href="/hospital" className="rounded-xl border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:border-slate-500">
              병원 홈
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:border-slate-500"
            >
              로그아웃
            </button>
          </div>
        </div>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-xl font-semibold text-slate-950">QR 제출 세션</h2>
            <p className="mt-2 text-sm text-slate-600">
              로그인한 병원 사용자에게 연결된 병원 기준으로 세션을 생성합니다.
            </p>
            <button
              type="button"
              onClick={createSession}
              disabled={loading}
              className="mt-5 w-full rounded-xl bg-slate-950 px-5 py-3 text-base font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? '생성 중...' : 'QR 제출 세션 생성'}
            </button>
            {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-xl font-semibold text-slate-950">현재 세션 상태</h2>
            <div className="mt-4 rounded-xl bg-white p-4 text-slate-700 shadow-sm">
              <p className="text-sm text-slate-500">상태</p>
              <p className="mt-2 text-lg font-semibold">{statusBadge}</p>
              {sessionInfo ? (
                <div className="mt-4 space-y-3 text-sm text-slate-600">
                  <p>병원: {sessionInfo.hospitalName}</p>
                  <p>세션 ID: {sessionInfo.sessionId}</p>
                  <p>만료: {new Date(sessionInfo.expiresAt).toLocaleString('ko-KR')}</p>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">세션을 생성하면 세부 정보가 표시됩니다.</p>
              )}
            </div>
          </div>
        </section>

        {sessionInfo ? (
          <section className="mt-8 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-xl font-semibold text-slate-950">제출 URL</h2>
              <p className="mt-2 text-slate-600">환자가 QR 스캔 또는 URL 입력 시 사용할 주소입니다.</p>
              <textarea
                readOnly
                value={sessionInfo.submitUrl}
                className="mt-4 min-h-[110px] w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900 outline-none"
              />
            </div>

            {submittedData ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <h2 className="text-xl font-semibold text-slate-950">수신된 제출 데이터</h2>
                <p className="mt-2 text-slate-600">환자가 제출한 데이터가 서버에 도착했습니다.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm">
                    <p className="font-medium">제출 데이터 ID</p>
                    <p className="mt-1 break-all text-slate-500">{submittedData.id}</p>
                    <p className="mt-4 font-medium">생성일</p>
                    <p className="mt-1 text-slate-500">{new Date(submittedData.created_at).toLocaleString('ko-KR')}</p>
                  </div>

                  <div className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm">
                    <p className="font-medium">요약</p>
                    <div className="mt-2 space-y-2">
                      {(() => {
                        const summary = submittedData.summary ?? summarizeRecords(submittedRecords);
                        return (
                          <pre className="overflow-x-auto rounded-2xl bg-slate-100 p-3 text-xs text-slate-700">
                            {JSON.stringify(summary, null, 2)}
                          </pre>
                        );
                      })()}
                    </div>
                  </div>
                </div>
                <HealthCharts records={submittedRecords} />
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <h2 className="text-xl font-semibold text-slate-950">제출 데이터 대기</h2>
                <p className="mt-2 text-slate-600">환자가 제출하면 이 영역에 데이터가 표시됩니다.</p>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
