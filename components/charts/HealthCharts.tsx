"use client";

import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import type { HealthRecord } from '@/lib/health/types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

type Props = { records: HealthRecord[] };

function formatDateLabel(d: string) {
  try {
    return new Date(d).toLocaleString('ko-KR');
  } catch {
    return d;
  }
}

export default function HealthCharts({ records }: Props) {
  const bp = records.filter((r) => r.recordType === 'blood_pressure');
  const glucose = records.filter((r) => r.recordType === 'blood_glucose');

  const bpLabels = bp.map((r) => formatDateLabel(r.measuredAt));
  const systolic = bp.map((r) => Number(r.values.systolic) || null);
  const diastolic = bp.map((r) => Number(r.values.diastolic) || null);

  const glucoseLabels = glucose.map((r) => formatDateLabel(r.measuredAt));
  const glucoseVals = glucose.map((r) => Number(r.values.glucose) || null);

  const bpData = {
    labels: bpLabels,
    datasets: [
      {
        label: '수축기 (mmHg)',
        data: systolic,
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239,68,68,0.08)',
        tension: 0.3,
      },
      {
        label: '이완기 (mmHg)',
        data: diastolic,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.08)',
        tension: 0.3,
      },
    ],
  };

  const glucoseData = {
    labels: glucoseLabels,
    datasets: [
      {
        label: '혈당 (mg/dL)',
        data: glucoseVals,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16,185,129,0.08)',
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="mt-6 grid gap-6">
      {bp.length > 0 ? (
        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <h3 className="text-sm font-medium text-slate-700">혈압 추세</h3>
          <div className="mt-3">
            <Line data={bpData} />
          </div>
        </div>
      ) : null}

      {glucose.length > 0 ? (
        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <h3 className="text-sm font-medium text-slate-700">혈당 추세</h3>
          <div className="mt-3">
            <Line data={glucoseData} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
