'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getSubmitHistory } from '@/lib/local-db/indexedDb';
import type { SubmitHistory } from '@/lib/health/types';

const recordTypeLabels: Record<string, string> = {
  blood_pressure: '혈압/맥박',
  blood_glucose: '혈당',
  body_status: '체중/체온',
  medication: '복약',
  symptom: '증상',
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('ko-KR');
};

export default function PatientSubmitHistoryPage() {
  const [histories, setHistories] = useState<SubmitHistory[]>([]);

  useEffect(() => {
    void getSubmitHistory().then((items) => {
      const sorted = [...items].sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
      );
      setHistories(sorted);
    });
  }, []);

  const successCount = useMemo(
    () => histories.filter((history) => history.success).length,
    [histories],
  );

  return (
    <main className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-3xl rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold">제출 이력</h1>
            <p className="mt-2 text-slate-600">이 기기에서 병원에 제출한 건강기록 이력을 확인합니다.</p>
          </div>
          <Link href="/patient/submit" className="rounded-2xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-700">
            새 제출
          </Link>
        </div>

        <section className="mt-7 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">전체 제출</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{histories.length}건</p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">성공 이력</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{successCount}건</p>
          </div>
        </section>

        <section className="mt-7 space-y-4">
          {histories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-600">
              아직 제출 이력이 없습니다. 병원 QR 또는 제출 URL로 기록을 제출하면 이곳에 표시됩니다.
            </div>
          ) : (
            histories.map((history) => (
              <article key={history.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">{history.hospitalName}</h2>
                    <p className="mt-1 text-sm text-slate-500">{formatDate(history.submittedAt)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${history.success ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {history.success ? '제출 완료' : '제출 실패'}
                  </span>
                </div>

                <div className="mt-4 rounded-2xl bg-white p-4 text-sm text-slate-700">
                  <div className="flex justify-between gap-4 border-b border-slate-100 py-2">
                    <span className="font-medium">제출 기간</span>
                    <span>{history.fromDate} - {history.toDate}</span>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <span className="font-medium">제출 항목</span>
                    <span className="text-right">
                      {history.includedTypes.map((type) => recordTypeLabels[type] ?? type).join(', ') || '없음'}
                    </span>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
