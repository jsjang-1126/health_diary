import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type TemplateItemInput = {
  recordItemCode?: string;
  itemLabel?: string;
  valueTypeCode?: string;
  unitCode?: string;
  scheduleCode?: string;
  referenceRangeCode?: string;
  isRequired?: boolean;
  defaultEnabled?: boolean;
  defaultIncludeInSubmit?: boolean;
  sortOrder?: number;
};

const normalizeCode = (value: unknown) => {
  return String(value ?? '').trim();
};

const optionalCode = (value: unknown) => {
  const code = normalizeCode(value);
  return code || null;
};

const normalizeBoolean = (value: unknown, fallback: boolean) => {
  return typeof value === 'boolean' ? value : fallback;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? '').trim();
    const careCategory = normalizeCode(body.careCategory);
    const status = String(body.status ?? 'active').trim() || 'active';
    const description = String(body.description ?? '').trim();
    const sortOrder = Number(body.sortOrder ?? 0);
    const isSystemDefault = Boolean(body.isSystemDefault);
    const items = Array.isArray(body.items) ? (body.items as TemplateItemInput[]) : [];

    if (!name || !careCategory) {
      return NextResponse.json({ error: '템플릿 이름과 관리 항목은 필수입니다.' }, { status: 400 });
    }

    const activeItems = items
      .filter((item) => normalizeCode(item.recordItemCode))
      .map((item, index) => ({
        recordItemCode: normalizeCode(item.recordItemCode),
        itemLabel: String(item.itemLabel ?? '').trim(),
        valueTypeCode: optionalCode(item.valueTypeCode),
        unitCode: optionalCode(item.unitCode),
        scheduleCode: optionalCode(item.scheduleCode),
        referenceRangeCode: optionalCode(item.referenceRangeCode),
        isRequired: normalizeBoolean(item.isRequired, false),
        defaultEnabled: normalizeBoolean(item.defaultEnabled, true),
        defaultIncludeInSubmit: normalizeBoolean(item.defaultIncludeInSubmit, true),
        sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : (index + 1) * 10,
      }));

    const supabase = createSupabaseServerClient();
    const templateResult = await supabase
      .from('care_templates')
      .upsert(
        {
          name,
          care_category: careCategory,
          status,
          description: description || null,
          recommended_record_types: activeItems.map((item) => item.recordItemCode),
          sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
          is_system_default: isSystemDefault,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'care_category,name' },
      )
      .select('id')
      .single();

    if (templateResult.error || !templateResult.data) {
      return NextResponse.json(
        { error: templateResult.error?.message ?? '관리 템플릿 저장에 실패했습니다.' },
        { status: 500 },
      );
    }

    const templateId = templateResult.data.id;
    const deleteResult = await supabase.from('care_template_items').delete().eq('care_template_id', templateId);

    if (deleteResult.error) {
      return NextResponse.json({ error: deleteResult.error.message }, { status: 500 });
    }

    if (activeItems.length > 0) {
      const itemResult = await supabase.from('care_template_items').insert(
        activeItems.map((item) => ({
          care_template_id: templateId,
          record_item_code: item.recordItemCode,
          item_label: item.itemLabel || null,
          value_type_code: item.valueTypeCode,
          unit_code: item.unitCode,
          schedule_code: item.scheduleCode,
          reference_range_code: item.referenceRangeCode,
          is_required: item.isRequired,
          default_enabled: item.defaultEnabled,
          default_include_in_submit: item.defaultIncludeInSubmit,
          sort_order: item.sortOrder,
        })),
      );

      if (itemResult.error) {
        return NextResponse.json({ error: itemResult.error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ id: templateId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '관리 템플릿 저장 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
