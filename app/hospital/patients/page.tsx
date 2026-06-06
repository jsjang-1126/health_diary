'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

type PatientSummary = {
  id: string;
  displayName: string;
  residentCode: string;
  phone: string;
  bloodType: string;
  primaryCareCategory: string;
  usageStatus: string;
  lastSeenAt: string | null;
  createdAt: string;
};

type CandidatePatient = {
  registrationId: string;
  registeredHospitalName: string;
  registeredHospitalPhone: string;
  registeredHospitalAddress: string;
  registeredAt: string;
  patient: PatientSummary;
};

type ActivePatient = {
  linkId: string;
  careCategory: string;
  displayLabel: string;
  memo: string;
  linkedAt: string;
  patient: PatientSummary;
};

type HospitalPatientsResponse = {
  hospitalId: string;
  hospitalName: string;
  candidates: CandidatePatient[];
  activePatients: ActivePatient[];
};

const formatDate = (value: string | null) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
};

const getCareLabel = (patient: PatientSummary, fallback = '') => (
  patient.primaryCareCategory || fallback || 'GENERAL'
);

export default function HospitalPatientsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [activeTab, setActiveTab] = useState<'candidates' | 'active'>('candidates');
  const [authLoading, setAuthLoading] = useState(true);
  const [accessToken, setAccessToken] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [data, setData] = useState<HospitalPatientsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [workingPatientId, setWorkingPatientId] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const authHeaders = useMemo(() => {
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  }, [accessToken]);

  const loadPatients = useCallback(async () => {
    if (!accessToken) return;

    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch('/api/hospital/patients', {
        headers: authHeaders,
      });
      const nextData = await response.json();
      if (!response.ok) {
        throw new Error(nextData.error ?? '환자 목록을 불러오지 못했습니다.');
      }
      setData(nextData);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '환자 목록 조회 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, authHeaders]);

  const runPatientAction = async (patientId: string, action: 'confirm' | 'unlink', careCategory?: string) => {
    if (!accessToken) {
      router.replace('/hospital/login?next=/hospital/patients');
      return;
    }

    setWorkingPatientId(patientId);
    setMessage(null);
    try {
      const response = await fetch('/api/hospital/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ action, patientId, careCategory }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? '환자 관리 작업에 실패했습니다.');
      }
      await loadPatients();
      setMessage(action === 'confirm' ? '우리병원 환자로 확인했습니다.' : '관리 안함으로 변경했습니다.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '환자 관리 작업 중 오류가 발생했습니다.');
    } finally {
      setWorkingPatientId('');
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
      setMessage('Supabase 공개 환경변수 설정이 필요합니다. NEXT_PUBLIC_SUPABASE_ANON_KEY를 확인하세요.');
      setAuthLoading(false);
      return;
    }

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      const session = sessionData.session;
      if (!session) {
        router.replace('/hospital/login?next=/hospital/patients');
        return;
      }
      setAccessToken(session.access_token);
      setUserEmail(session.user.email ?? '');
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace('/hospital/login?next=/hospital/patients');
        return;
      }
      setAccessToken(session.access_token);
      setUserEmail(session.user.email ?? '');
      setAuthLoading(false);
    });

    return () => listener.subscription.unsubscribe();
  }, [router, supabase]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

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
          <div>
            <p className="text-sm font-semibold text-slate-500">병원 PC 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">환자관리</h1>
            <p className="mt-3 text-slate-600">
              환자가 다닌다고 등록한 후보를 우리병원 환자로 확인하고, 현재 환자 연결 상태를 관리합니다.
            </p>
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

        <section className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-500">현재 병원</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">{data?.hospitalName ?? '-'}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadPatients()}
            disabled={loading}
            className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
          >
            {loading ? '새로고침 중' : '새로고침'}
          </button>
        </section>

        {message ? (
          <p className="mt-4 rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">{message}</p>
        ) : null}

        <section className="mt-8">
          <div className="flex rounded-2xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('candidates')}
              className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === 'candidates'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              미등록 후보 환자 {data?.candidates.length ?? 0}명
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === 'active'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              등록 환자 목록 {data?.activePatients.length ?? 0}명
            </button>
          </div>

          {activeTab === 'candidates' ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500">확인 필요</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950">미등록 후보 환자</h2>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-600">
                {data?.candidates.length ?? 0}명
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {(data?.candidates ?? []).map((candidate) => (
                <div key={candidate.registrationId} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{candidate.patient.displayName}</p>
                      <p className="mt-1 text-sm text-slate-600">{candidate.patient.phone || '전화번호 없음'}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {candidate.patient.residentCode || '주민번호 일부 없음'} · {getCareLabel(candidate.patient)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void runPatientAction(candidate.patient.id, 'confirm', candidate.patient.primaryCareCategory)}
                      disabled={workingPatientId === candidate.patient.id}
                      className="shrink-0 rounded-xl bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
                    >
                      확인
                    </button>
                  </div>
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                    <p>환자 등록 병원: {candidate.registeredHospitalName}</p>
                    <p className="mt-1">환자 등록일: {formatDate(candidate.registeredAt)}</p>
                  </div>
                </div>
              ))}

              {data && data.candidates.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
                  확인할 후보 환자가 없습니다.
                </p>
              ) : null}
            </div>
          </div>
          ) : null}

          {activeTab === 'active' ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500">우리병원</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950">등록 환자 목록</h2>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">
                {data?.activePatients.length ?? 0}명
              </span>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                    <th className="px-3 py-3">환자</th>
                    <th className="px-3 py-3">관리 항목</th>
                    <th className="px-3 py-3">최근 내원</th>
                    <th className="px-3 py-3">등록일</th>
                    <th className="px-3 py-3 text-right">작업</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.activePatients ?? []).map((activePatient) => (
                    <tr key={activePatient.linkId} className="align-top">
                      <td className="px-3 py-4">
                        <p className="font-semibold text-slate-950">{activePatient.patient.displayName}</p>
                        <p className="mt-1 text-xs text-slate-500">{activePatient.patient.phone || '-'}</p>
                        <p className="mt-1 text-xs text-slate-400">{activePatient.patient.residentCode || '-'}</p>
                      </td>
                      <td className="px-3 py-4 text-slate-600">{getCareLabel(activePatient.patient, activePatient.careCategory)}</td>
                      <td className="px-3 py-4 text-slate-600">{formatDate(activePatient.patient.lastSeenAt)}</td>
                      <td className="px-3 py-4 text-slate-600">{formatDate(activePatient.linkedAt)}</td>
                      <td className="px-3 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void runPatientAction(activePatient.patient.id, 'unlink')}
                          disabled={workingPatientId === activePatient.patient.id}
                          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-500 disabled:opacity-60"
                        >
                          관리 안함
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {data && data.activePatients.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                  우리병원 환자로 확인된 환자가 없습니다.
                </p>
              ) : null}
            </div>
          </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
