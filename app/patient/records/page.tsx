'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getHealthRecords } from '@/lib/local-db/indexedDb';
import type { HealthRecord } from '@/lib/health/types';

const recordTitles: Record<HealthRecord['recordType'], string> = {
  blood_pressure: '혈압/맥박',
  blood_glucose: '혈당',
  body_status: '체중/체온',
  medication: '복약',
  symptom: '증상',
};

export default function PatientRecordsPage() {
  const [records, setRecords] = useState<HealthRecord[]>([]);

  useEffect(() => {
    void getHealthRecords().then((items) => setRecords(items.reverse()));
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-3xl rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">내 기록</h1>
            <p className="mt-2 text-slate-600">모바일에서 빠르게 기록하고 관리하세요.</p>
          </div>
          <Link href="/patient/records/new" className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
            새 기록 추가
          </Link>
        </div>

        <section className="mt-7 space-y-4">
          {records.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-600">
              아직 기록이 없습니다. 오른쪽 상단 버튼을 눌러 측정값을 추가하세요.
            </div>
          ) : (
            records.map((record) => (
              <div key={record.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{recordTitles[record.recordType]}</h2>
                    <p className="mt-1 text-sm text-slate-500">{new Date(record.measuredAt).toLocaleString('ko-KR')}</p>
                  </div>
                  <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700">{record.recordType}</span>
                </div>
                <div className="mt-4 space-y-2 text-slate-700">
                  {Object.entries(record.values).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between gap-2 text-sm sm:text-base">
                      <span className="font-medium text-slate-700">{key}</span>
                      <span>{String(value)}</span>
                    </div>
                  ))}
                  {record.memo ? <p className="mt-2 rounded-2xl bg-slate-100 p-3 text-sm text-slate-700">메모: {record.memo}</p> : null}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
