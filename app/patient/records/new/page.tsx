'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { addHealthRecord } from '@/lib/local-db/indexedDb';
import type { HealthRecord, RecordType } from '@/lib/health/types';

const recordOptions: { value: RecordType; label: string }[] = [
  { value: 'blood_pressure', label: '혈압/맥박' },
  { value: 'blood_glucose', label: '혈당' },
  { value: 'body_status', label: '체중/체온' },
  { value: 'medication', label: '복약' },
  { value: 'symptom', label: '증상' },
];

const initialValues: Record<RecordType, Record<string, string>> = {
  blood_pressure: { systolic: '', diastolic: '', pulse: '' },
  blood_glucose: { glucose: '', glucoseType: 'fasting' },
  body_status: { weight: '', temperature: '' },
  medication: { taken: 'true', medicineName: '', doseTime: 'morning' },
  symptom: { memo: '' },
};

type InputMode = 'search' | 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'url' | 'none';

const measurementLabels: Record<RecordType, Array<{ key: string; label: string; type: string; inputMode?: InputMode }>> = {
  blood_pressure: [
    { key: 'systolic', label: '수축기 (mmHg)', type: 'number', inputMode: 'numeric' },
    { key: 'diastolic', label: '이완기 (mmHg)', type: 'number', inputMode: 'numeric' },
    { key: 'pulse', label: '맥박 (bpm)', type: 'number', inputMode: 'numeric' },
  ],
  blood_glucose: [
    { key: 'glucose', label: '혈당 (mg/dL)', type: 'number', inputMode: 'numeric' },
    { key: 'glucoseType', label: '측정 유형', type: 'text', inputMode: 'text' },
  ],
  body_status: [
    { key: 'weight', label: '체중 (kg)', type: 'number', inputMode: 'decimal' },
    { key: 'temperature', label: '체온 (℃)', type: 'number', inputMode: 'decimal' },
  ],
  medication: [
    { key: 'medicineName', label: '약 이름', type: 'text', inputMode: 'text' },
    { key: 'doseTime', label: '복용 시간', type: 'text', inputMode: 'text' },
  ],
  symptom: [{ key: 'memo', label: '증상 메모', type: 'text', inputMode: 'text' }],
};

export default function NewHealthRecordPage() {
  const router = useRouter();
  const [recordType, setRecordType] = useState<RecordType>('blood_pressure');
  const [measuredAt, setMeasuredAt] = useState(new Date().toISOString().slice(0, 16));
  const [values, setValues] = useState<Record<string, string>>(initialValues.blood_pressure);
  const [memo, setMemo] = useState('');
  const [saving, setSaving] = useState(false);

  const fields = useMemo(() => measurementLabels[recordType], [recordType]);

  const handleTypeChange = (type: RecordType) => {
    setRecordType(type);
    setValues(initialValues[type]);
    setMemo('');
  };

  const handleChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    const now = new Date();
    const id = `${now.getTime()}-${Math.random().toString(16).slice(2)}`;
    const parsedValues: Record<string, number | string | boolean | null> = {};

    fields.forEach(({ key, type }) => {
      const raw = values[key] ?? '';
      if (type === 'number') {
        parsedValues[key] = raw === '' ? null : Number(raw);
      } else {
        parsedValues[key] = raw;
      }
    });

    if (recordType === 'medication') {
      parsedValues.taken = values.taken === 'true';
    }

    const record: HealthRecord = {
      id,
      recordType,
      measuredAt: new Date(measuredAt).toISOString(),
      values: parsedValues,
      memo: memo.trim() || undefined,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    await addHealthRecord(record);
    router.push('/patient/records');
  };

  return (
    <main className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-3xl rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-semibold">새 측정 기록</h1>
          <p className="text-slate-600">모바일에서 빠르게 입력할 수 있도록 구성된 측정 기록 화면입니다.</p>
        </div>

        <section className="mt-7 space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <label className="block text-sm font-medium text-slate-700">측정 항목</label>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {recordOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleTypeChange(option.value)}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${recordType === option.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <label className="block text-sm font-medium text-slate-700">측정 일시</label>
            <input
              type="datetime-local"
              value={measuredAt}
              onChange={(event) => setMeasuredAt(event.target.value)}
              className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-slate-900"
            />
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-4">
              {fields.map(({ key, label, type, inputMode }) => (
                <label key={key} className="space-y-2 text-sm font-medium text-slate-700">
                  <span>{label}</span>
                  <input
                    type={type}
                    inputMode={inputMode}
                    value={values[key] ?? ''}
                    onChange={(event) => handleChange(key, event.target.value)}
                    className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-slate-900"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <label className="block text-sm font-medium text-slate-700">메모</label>
            <textarea
              rows={4}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              placeholder="필요한 경우 증상이나 복용 상황을 간단히 입력하세요."
              className="mt-3 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-slate-900"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full rounded-3xl bg-slate-900 px-5 py-4 text-base font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? '저장 중...' : '기록 저장'}
          </button>
        </section>
      </div>
    </main>
  );
}
