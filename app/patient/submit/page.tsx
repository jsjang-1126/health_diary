"use client";

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { addSubmitHistory, getHealthRecords } from '@/lib/local-db/indexedDb';
import type { HealthRecord, RecordType } from '@/lib/health/types';

const recordTypeLabels: Record<RecordType, string> = {
  blood_pressure: '혈압/맥박',
  blood_glucose: '혈당',
  body_status: '체중/체온',
  medication: '복약',
  symptom: '증상',
};

const allTypes: RecordType[] = ['blood_pressure', 'blood_glucose', 'body_status', 'medication', 'symptom'];

export default function PatientSubmitPage() {
  const [sessionUrl, setSessionUrl] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [token, setToken] = useState('');
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<RecordType[]>(allTypes);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const QRScanner = dynamic(() => import('@/components/qr/QRScanner'), { ssr: false });

  useEffect(() => {
    void getHealthRecords().then((items) => setRecords(items));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const sessionIdParam = params.get('session_id');
    const tokenParam = params.get('token');
    if (sessionIdParam) {
      setSessionId(sessionIdParam);
    }
    if (tokenParam) {
      setToken(tokenParam);
    }
  }, []);

  useEffect(() => {
    const today = new Date();
    const earlier = new Date();
    earlier.setDate(today.getDate() - 30);
    setFromDate(earlier.toISOString().slice(0, 10));
    setToDate(today.toISOString().slice(0, 10));
  }, []);

  const parseSessionUrl = (value?: string) => {
    const urlValue = value ?? sessionUrl;
    try {
      const parsed = new URL(urlValue);
      const sessionIdFromUrl = parsed.searchParams.get('session_id');
      const tokenFromUrl = parsed.searchParams.get('token');
      if (!sessionIdFromUrl || !tokenFromUrl) {
        setMessage('유효한 session_id와 token이 포함된 URL을 입력하세요.');
        return;
      }
      setSessionId(sessionIdFromUrl);
      setToken(tokenFromUrl);
      setMessage('세션 URL이 정상적으로 파싱되었습니다.');
    } catch {
      if (value) {
        setMessage('올바른 URL을 입력하세요.');
      }
    }
  };

  const toggleType = (type: RecordType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  };

  const filteredRecords = useMemo(() => {
    const start = new Date(fromDate).getTime();
    const end = new Date(toDate).getTime();
    return records.filter((record) => {
      const measuredAt = new Date(record.measuredAt).getTime();
      return selectedTypes.includes(record.recordType) && measuredAt >= start && measuredAt <= end;
    });
  }, [records, selectedTypes, fromDate, toDate]);

  const submit = async () => {
    if (!sessionId || !token) {
      setMessage('세션 ID와 토큰이 필요합니다.');
      return;
    }
    if (!agree) {
      setMessage('동의가 필요합니다.');
      return;
    }
    if (filteredRecords.length === 0) {
      setMessage('선택된 기간과 항목에 해당하는 기록이 없습니다.');
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/patient/submit-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          token,
          records: filteredRecords,
          submitOptions: { fromDate, toDate, types: selectedTypes },
          patientSummary: { recordCount: filteredRecords.length },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? '제출에 실패했습니다.');
      }

      await addSubmitHistory({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        hospitalName: '병원 제출',
        submittedAt: new Date().toISOString(),
        fromDate,
        toDate,
        includedTypes: selectedTypes,
        success: true,
      });
      setMessage('제출이 완료되었습니다.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '제출 중 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-4xl rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <h1 className="text-3xl font-semibold">병원 제출</h1>
        <p className="mt-3 text-slate-600">QR 또는 제출 URL로 병원 세션을 연결한 뒤, 선택한 기간과 항목을 제출합니다.</p>

        <section className="mt-8 space-y-6">
          <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-semibold">1. 세션 URL 입력</h2>
            <p className="mt-2 text-slate-600">병원 화면에서 받은 제출 URL을 붙여넣고 세션을 연결하세요.</p>
            <textarea
              rows={3}
              value={sessionUrl}
              onChange={(event) => {
                const value = event.target.value;
                setSessionUrl(value);
                parseSessionUrl(value);
              }}
              placeholder="https://example.com/patient/submit?session_id=...&token=..."
              className="mt-4 w-full rounded-3xl border border-slate-200 bg-white p-4 text-base text-slate-900 outline-none focus:border-slate-900"
            />
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>세션 ID 직접 입력</span>
                <input
                  type="text"
                  value={sessionId}
                  onChange={(event) => setSessionId(event.target.value)}
                  placeholder="session_id"
                  className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-slate-900"
                />
              </label>
              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>토큰 직접 입력</span>
                <input
                  type="text"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="token"
                  className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-slate-900"
                />
              </label>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => parseSessionUrl()}
                className="rounded-3xl bg-slate-900 px-5 py-4 text-base font-semibold text-white transition hover:bg-slate-700"
              >
                URL 파싱하기
              </button>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="rounded-3xl bg-slate-100 px-5 py-4 text-base font-semibold text-slate-900 transition hover:bg-slate-200"
              >
                QR 스캔
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-500">QR 스캔이 어려운 경우 병원에서 받은 URL 또는 session_id/token을 직접 입력하세요.</p>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-semibold">2. 제출 기간 및 항목 선택</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>시작 날짜</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-slate-900"
                />
              </label>
              <label className="space-y-2 text-sm font-medium text-slate-700">
                <span>종료 날짜</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                  className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-slate-900"
                />
              </label>
            </div>

            <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-medium text-slate-700">제출 항목</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {allTypes.map((type) => (
                  <button
                    type="button"
                    key={type}
                    onClick={() => toggleType(type)}
                    className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${selectedTypes.includes(type) ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300'}`}
                  >
                    {recordTypeLabels[type]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-semibold">3. 제출 동의</h2>
            <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
              <p>기차나의원에 선택한 기간의 건강기록을 제출합니다.</p>
              <p className="mt-3">제출 항목: {selectedTypes.map((type) => recordTypeLabels[type]).join(', ') || '없음'}</p>
              <p className="mt-2">선택된 기록 수: {filteredRecords.length}</p>
              <p className="mt-2 text-slate-500">제출된 기록은 병원 진료 참고용으로 임시 저장됩니다.</p>
            </div>
            <label className="mt-4 flex items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} className="h-5 w-5 rounded border-slate-300 text-slate-900" />
              <span>위 내용을 확인하였으며, 병원에 제출하는 것에 동의합니다.</span>
            </label>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-semibold">4. 제출 정보</h2>
            <p className="mt-3 text-slate-600">선택된 데이터를 서버로 전송합니다. 제출 후에는 병원에서 수신 상태를 확인할 수 있습니다.</p>
            <button
              type="button"
              onClick={submit}
              disabled={submitting}
              className="mt-4 w-full rounded-3xl bg-slate-900 px-5 py-4 text-base font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? '제출 중...' : '제출하기'}
            </button>
            {message ? <p className="mt-4 text-sm text-slate-700">{message}</p> : null}
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-semibold">선택된 기록 미리보기</h2>
            <p className="mt-2 text-slate-600">현재 필터에 해당하는 기록이 아래에 표시됩니다.</p>
            <div className="mt-4 space-y-4">
              {filteredRecords.length === 0 ? (
                <p className="text-sm text-slate-500">적용된 기간과 항목에 해당하는 기록이 없습니다.</p>
              ) : (
                filteredRecords.slice(0, 5).map((record) => (
                  <div key={record.id} className="rounded-3xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-700">{recordTypeLabels[record.recordType]}</p>
                    <p className="mt-2 text-sm text-slate-500">{new Date(record.measuredAt).toLocaleString('ko-KR')}</p>
                    <div className="mt-3 text-sm text-slate-700">
                      {Object.entries(record.values).map(([key, value]) => (
                        <div key={key} className="flex justify-between gap-4 border-b border-slate-100 py-1">
                          <span>{key}</span>
                          <span>{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
      {scannerOpen ? (
        <QRScanner
          onResult={(text: string) => {
            setSessionUrl(text);
            setScannerOpen(false);
            setMessage('QR 스캔 완료: URL이 입력되었습니다. URL 파싱을 눌러 연결하세요.');
          }}
          onClose={() => setScannerOpen(false)}
        />
      ) : null}
    </main>
  );
}
