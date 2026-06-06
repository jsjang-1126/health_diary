import Link from 'next/link';
import CareTemplateManager from '@/components/admin/CareTemplateManager';
import type { CareTemplateItemRow, CareTemplateRow } from '@/components/admin/CareTemplateManager';
import type { ReferenceCodeRow } from '@/lib/admin/referenceCodes';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function AdminCareTemplatesPage() {
  const supabase = createSupabaseServerClient();

  const [templatesResult, itemsResult, referenceCodesResult] = await Promise.all([
    supabase
      .from('care_templates')
      .select('id, name, care_category, status, description, recommended_record_types, sort_order, is_system_default, created_at, updated_at')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('care_template_items')
      .select(
        'id, care_template_id, record_item_code, item_label, value_type_code, unit_code, schedule_code, reference_range_code, is_required, default_enabled, default_include_in_submit, sort_order',
      )
      .order('sort_order', { ascending: true }),
    supabase
      .from('reference_codes')
      .select('id, group_code, code, name, description, sort_order, status, metadata, created_at, updated_at')
      .in('group_code', ['CARE_CATEGORY', 'RECORD_ITEM', 'VALUE_TYPE', 'UNIT', 'RECORD_SCHEDULE', 'REFERENCE_RANGE'])
      .eq('status', 'active')
      .order('group_code', { ascending: true })
      .order('sort_order', { ascending: true }),
  ]);

  const hasSchemaError = Boolean(templatesResult.error || itemsResult.error || referenceCodesResult.error);
  const schemaErrors = [templatesResult.error, itemsResult.error, referenceCodesResult.error];

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500">시스템 운영관리자 화면</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">관리 템플릿 설정</h1>
              <p className="mt-3 max-w-3xl leading-7 text-slate-600">
                환자에게 관리 항목을 적용할 때 기본으로 제안할 기록항목, 값 유형, 단위, 기록 주기, 제출 포함 여부를 설정합니다.
              </p>
            </div>
            <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">
              관리자 홈
            </Link>
          </div>
        </section>

        {hasSchemaError ? (
          <div className="space-y-3">
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
              관리 템플릿 항목 테이블이 아직 적용되지 않았습니다. `sql/009_care_template_items.sql`을 Supabase에 적용하면 화면을 사용할 수 있습니다.
            </p>
            {schemaErrors.map((error, index) =>
              error ? (
                <p key={index} className="rounded-xl bg-white p-4 text-xs text-slate-500">
                  {error.message}
                </p>
              ) : null,
            )}
          </div>
        ) : (
          <CareTemplateManager
            templates={(templatesResult.data ?? []) as CareTemplateRow[]}
            templateItems={(itemsResult.data ?? []) as CareTemplateItemRow[]}
            referenceCodes={(referenceCodesResult.data ?? []) as ReferenceCodeRow[]}
          />
        )}
      </div>
    </main>
  );
}
