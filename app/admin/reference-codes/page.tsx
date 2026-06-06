import Link from 'next/link';
import ReferenceCodeManager from '@/components/admin/ReferenceCodeManager';
import type { ReferenceCodeRow } from '@/lib/admin/referenceCodes';
import { getReferenceCodeGroups } from '@/lib/admin/referenceCodes';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function AdminReferenceCodesPage() {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from('reference_codes')
    .select('id, group_code, code, name, description, sort_order, status, metadata, created_at, updated_at')
    .order('group_code', { ascending: true })
    .order('sort_order', { ascending: true })
    .order('code', { ascending: true });

  const codes = (result.data ?? []) as ReferenceCodeRow[];
  const groups = getReferenceCodeGroups(codes);

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500">시스템 운영관리자 화면</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">기준정보 관리</h1>
              <p className="mt-3 max-w-3xl leading-7 text-slate-600">
                관리 항목, 기록 항목, 값 유형, 단위, 기록 주기, 기준 범위 같은 코드성 정보를 한 화면에서 관리합니다.
              </p>
            </div>
            <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">
              관리자 홈
            </Link>
          </div>
        </section>

        {result.error ? (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            기준정보 테이블이 아직 적용되지 않았습니다. `sql/006_reference_codes.sql`을 Supabase에 적용하면 관리 화면을 사용할 수 있습니다.
          </p>
        ) : (
          <ReferenceCodeManager groups={groups} initialCodes={codes} />
        )}
      </div>
    </main>
  );
}
