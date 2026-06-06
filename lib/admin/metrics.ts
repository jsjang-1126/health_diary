import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AdminMetric = {
  label: string;
  value: number | null;
  error?: string;
};

export const getTableCount = async (tableName: string): Promise<number | null> => {
  const supabase = createSupabaseServerClient();
  const result = await supabase.from(tableName).select('id', { count: 'exact', head: true });

  if (result.error) {
    return null;
  }

  return result.count ?? 0;
};

export const getAdminMetrics = async (): Promise<AdminMetric[]> => {
  const metricTargets = [
    { label: '등록 병원', table: 'hospitals' },
    { label: '병원 사용자', table: 'hospital_users' },
    { label: '등록 환자 메타', table: 'patients' },
    { label: '환자 등록 병원', table: 'patient_registered_hospitals' },
    { label: '병원-환자 연결', table: 'hospital_patient_links' },
    { label: '기준정보 코드', table: 'reference_codes' },
    { label: '관리 템플릿 항목', table: 'care_template_items' },
    { label: 'QR 제출 세션', table: 'submit_sessions' },
    { label: '임시 제출 데이터', table: 'submitted_health_data' },
  ];

  return Promise.all(
    metricTargets.map(async (target) => ({
      label: target.label,
      value: await getTableCount(target.table),
    })),
  );
};
