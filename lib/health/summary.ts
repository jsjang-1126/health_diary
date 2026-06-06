import type { HealthRecord } from './types';

type BPStats = {
  count: number;
  avgSystolic: number | null;
  avgDiastolic: number | null;
  maxSystolic: number | null;
  maxDiastolic: number | null;
  minSystolic: number | null;
  minDiastolic: number | null;
  latestSystolic: number | null;
  latestDiastolic: number | null;
  overThresholdCount: number;
};

type GlucoseStats = {
  count: number;
  avgGlucose: number | null;
  maxGlucose: number | null;
  minGlucose: number | null;
  latestGlucose: number | null;
  overThresholdCount: number;
};

type WeightStats = {
  count: number;
  firstWeight: number | null;
  latestWeight: number | null;
  weightChange: number | null;
  maxWeight: number | null;
  minWeight: number | null;
};

type TempStats = {
  count: number;
  avgTemperature: number | null;
  maxTemperature: number | null;
  latestTemperature: number | null;
  over375Count: number;
};

type MedicationStats = {
  count: number;
  takenCount: number;
  missedCount: number;
  takenRate: number | null;
};

export type Summary = {
  bloodPressure?: BPStats;
  bloodGlucose?: GlucoseStats;
  weight?: WeightStats;
  temperature?: TempStats;
  medication?: MedicationStats;
};

export function summarizeRecords(records: HealthRecord[] = []): Summary {
  const bpRecords = records.filter((r) => r.recordType === 'blood_pressure');
  const glucoseRecords = records.filter((r) => r.recordType === 'blood_glucose');
  const weightRecords = records.filter((r) => r.recordType === 'body_status');
  const tempRecords = records.filter((r) => r.recordType === 'body_status');
  const medicationRecords = records.filter((r) => r.recordType === 'medication');

  const bp: BPStats | undefined = bpRecords.length
    ? (() => {
        const systolics = bpRecords.map((r) => Number(r.values.systolic)).filter(Boolean);
        const diastolics = bpRecords.map((r) => Number(r.values.diastolic)).filter(Boolean);
        const latest = bpRecords.reduce((a, b) => (new Date(a.measuredAt) > new Date(b.measuredAt) ? a : b));
        const overThreshold = bpRecords.filter((r) => {
          const s = Number(r.values.systolic);
          const d = Number(r.values.diastolic);
          return (s && s >= 140) || (d && d >= 90);
        }).length;

        return {
          count: bpRecords.length,
          avgSystolic: systolics.length ? systolics.reduce((s, v) => s + v, 0) / systolics.length : null,
          avgDiastolic: diastolics.length ? diastolics.reduce((s, v) => s + v, 0) / diastolics.length : null,
          maxSystolic: systolics.length ? Math.max(...systolics) : null,
          maxDiastolic: diastolics.length ? Math.max(...diastolics) : null,
          minSystolic: systolics.length ? Math.min(...systolics) : null,
          minDiastolic: diastolics.length ? Math.min(...diastolics) : null,
          latestSystolic: latest ? Number(latest.values.systolic) || null : null,
          latestDiastolic: latest ? Number(latest.values.diastolic) || null : null,
          overThresholdCount: overThreshold,
        };
      })()
    : undefined;

  const glucose: GlucoseStats | undefined = glucoseRecords.length
    ? (() => {
        const vals = glucoseRecords.map((r) => Number(r.values.glucose)).filter(Boolean);
        const latest = glucoseRecords.reduce((a, b) => (new Date(a.measuredAt) > new Date(b.measuredAt) ? a : b));
        const over = vals.filter((v) => v >= 126).length;
        return {
          count: glucoseRecords.length,
          avgGlucose: vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null,
          maxGlucose: vals.length ? Math.max(...vals) : null,
          minGlucose: vals.length ? Math.min(...vals) : null,
          latestGlucose: latest ? Number(latest.values.glucose) || null : null,
          overThresholdCount: over,
        };
      })()
    : undefined;

  const weight: WeightStats | undefined = weightRecords.length
    ? (() => {
        const weights = weightRecords.map((r) => Number(r.values.weight)).filter(Boolean);
        const first = weightRecords.slice().sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime())[0];
        const latest = weightRecords.slice().sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())[0];
        return {
          count: weightRecords.length,
          firstWeight: first ? Number(first.values.weight) || null : null,
          latestWeight: latest ? Number(latest.values.weight) || null : null,
          weightChange: first && latest ? Number(latest.values.weight) - Number(first.values.weight) : null,
          maxWeight: weights.length ? Math.max(...weights) : null,
          minWeight: weights.length ? Math.min(...weights) : null,
        };
      })()
    : undefined;

  const temp: TempStats | undefined = tempRecords.length
    ? (() => {
        const temps = tempRecords.map((r) => Number(r.values.temperature)).filter(Boolean);
        const latest = tempRecords.reduce((a, b) => (new Date(a.measuredAt) > new Date(b.measuredAt) ? a : b));
        const over = temps.filter((t) => t >= 37.5).length;
        return {
          count: tempRecords.length,
          avgTemperature: temps.length ? temps.reduce((s, v) => s + v, 0) / temps.length : null,
          maxTemperature: temps.length ? Math.max(...temps) : null,
          latestTemperature: latest ? Number(latest.values.temperature) || null : null,
          over375Count: over,
        };
      })()
    : undefined;

  const medication: MedicationStats | undefined = medicationRecords.length
    ? (() => {
        const taken = medicationRecords.filter((r) => r.values.taken === true || r.values.taken === 'true').length;
        const missed = medicationRecords.length - taken;
        return {
          count: medicationRecords.length,
          takenCount: taken,
          missedCount: missed,
          takenRate: medicationRecords.length ? Math.round((taken / medicationRecords.length) * 1000) / 10 : null,
        };
      })()
    : undefined;

  const summary: Summary = {};
  if (bp) summary.bloodPressure = bp;
  if (glucose) summary.bloodGlucose = glucose;
  if (weight) summary.weight = weight;
  if (temp) summary.temperature = temp;
  if (medication) summary.medication = medication;

  return summary;
}

export default summarizeRecords;
