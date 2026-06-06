'use client';

import { FormEvent, useMemo, useState } from 'react';
import type { ReferenceCodeRow } from '@/lib/admin/referenceCodes';

export type CareTemplateRow = {
  id: string;
  name: string;
  care_category: string;
  status: string;
  description: string | null;
  recommended_record_types: string[] | null;
  sort_order: number | null;
  is_system_default: boolean | null;
  created_at: string;
  updated_at: string;
};

export type CareTemplateItemRow = {
  id: string;
  care_template_id: string;
  record_item_code: string;
  item_label: string | null;
  value_type_code: string | null;
  unit_code: string | null;
  schedule_code: string | null;
  reference_range_code: string | null;
  is_required: boolean;
  default_enabled: boolean;
  default_include_in_submit: boolean;
  sort_order: number;
};

type CareTemplateManagerProps = {
  templates: CareTemplateRow[];
  templateItems: CareTemplateItemRow[];
  referenceCodes: ReferenceCodeRow[];
};

type TemplateItemForm = {
  recordItemCode: string;
  enabled: boolean;
  itemLabel: string;
  valueTypeCode: string;
  unitCode: string;
  scheduleCode: string;
  referenceRangeCode: string;
  isRequired: boolean;
  defaultEnabled: boolean;
  defaultIncludeInSubmit: boolean;
  sortOrder: string;
};

type TemplateForm = {
  name: string;
  careCategory: string;
  status: string;
  description: string;
  sortOrder: string;
  isSystemDefault: boolean;
  items: TemplateItemForm[];
};

const getMetadataString = (code: ReferenceCodeRow, key: string) => {
  const value = code.metadata?.[key];
  return typeof value === 'string' ? value : '';
};

const getCodes = (referenceCodes: ReferenceCodeRow[], groupCode: string) => {
  return referenceCodes
    .filter((code) => code.group_code === groupCode && code.status === 'active')
    .sort((left, right) => left.sort_order - right.sort_order || left.code.localeCompare(right.code));
};

const buildEmptyForm = (referenceCodes: ReferenceCodeRow[]): TemplateForm => {
  const careCategories = getCodes(referenceCodes, 'CARE_CATEGORY');
  const recordItems = getCodes(referenceCodes, 'RECORD_ITEM');

  return {
    name: '',
    careCategory: careCategories[0]?.code ?? '',
    status: 'active',
    description: '',
    sortOrder: '0',
    isSystemDefault: false,
    items: recordItems.map((item, index) => ({
      recordItemCode: item.code,
      enabled: false,
      itemLabel: item.name,
      valueTypeCode: getMetadataString(item, 'valueType').toUpperCase(),
      unitCode: '',
      scheduleCode: '',
      referenceRangeCode: '',
      isRequired: false,
      defaultEnabled: true,
      defaultIncludeInSubmit: true,
      sortOrder: String((index + 1) * 10),
    })),
  };
};

export default function CareTemplateManager({ templates, templateItems, referenceCodes }: CareTemplateManagerProps) {
  const careCategories = useMemo(() => getCodes(referenceCodes, 'CARE_CATEGORY'), [referenceCodes]);
  const recordItems = useMemo(() => getCodes(referenceCodes, 'RECORD_ITEM'), [referenceCodes]);
  const valueTypes = useMemo(() => getCodes(referenceCodes, 'VALUE_TYPE'), [referenceCodes]);
  const units = useMemo(() => getCodes(referenceCodes, 'UNIT'), [referenceCodes]);
  const schedules = useMemo(() => getCodes(referenceCodes, 'RECORD_SCHEDULE'), [referenceCodes]);
  const referenceRanges = useMemo(() => getCodes(referenceCodes, 'REFERENCE_RANGE'), [referenceCodes]);
  const [form, setForm] = useState<TemplateForm>(() => buildEmptyForm(referenceCodes));
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const itemMapByTemplate = useMemo(() => {
    return templateItems.reduce<Record<string, CareTemplateItemRow[]>>((acc, item) => {
      acc[item.care_template_id] = [...(acc[item.care_template_id] ?? []), item];
      return acc;
    }, {});
  }, [templateItems]);

  const careCategoryName = (code: string) => {
    return careCategories.find((item) => item.code === code)?.name ?? code;
  };

  const newTemplate = () => {
    setSelectedTemplateId('');
    setForm(buildEmptyForm(referenceCodes));
    setMessage(null);
  };

  const editTemplate = (template: CareTemplateRow) => {
    const items = itemMapByTemplate[template.id] ?? [];
    const itemsByRecordCode = new Map(items.map((item) => [item.record_item_code, item]));

    setSelectedTemplateId(template.id);
    setForm({
      name: template.name,
      careCategory: template.care_category,
      status: template.status,
      description: template.description ?? '',
      sortOrder: String(template.sort_order ?? 0),
      isSystemDefault: Boolean(template.is_system_default),
      items: recordItems.map((recordItem, index) => {
        const item = itemsByRecordCode.get(recordItem.code);

        return {
          recordItemCode: recordItem.code,
          enabled: Boolean(item),
          itemLabel: item?.item_label ?? recordItem.name,
          valueTypeCode: item?.value_type_code ?? getMetadataString(recordItem, 'valueType').toUpperCase(),
          unitCode: item?.unit_code ?? '',
          scheduleCode: item?.schedule_code ?? '',
          referenceRangeCode: item?.reference_range_code ?? '',
          isRequired: item?.is_required ?? false,
          defaultEnabled: item?.default_enabled ?? true,
          defaultIncludeInSubmit: item?.default_include_in_submit ?? true,
          sortOrder: String(item?.sort_order ?? (index + 1) * 10),
        };
      }),
    });
    setMessage(null);
  };

  const updateItem = (recordItemCode: string, patch: Partial<TemplateItemForm>) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item) => (item.recordItemCode === recordItemCode ? { ...item, ...patch } : item)),
    }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch('/api/admin/care-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          careCategory: form.careCategory,
          status: form.status,
          description: form.description,
          sortOrder: Number(form.sortOrder),
          isSystemDefault: form.isSystemDefault,
          items: form.items
            .filter((item) => item.enabled)
            .map((item) => ({
              recordItemCode: item.recordItemCode,
              itemLabel: item.itemLabel,
              valueTypeCode: item.valueTypeCode,
              unitCode: item.unitCode,
              scheduleCode: item.scheduleCode,
              referenceRangeCode: item.referenceRangeCode,
              isRequired: item.isRequired,
              defaultEnabled: item.defaultEnabled,
              defaultIncludeInSubmit: item.defaultIncludeInSubmit,
              sortOrder: Number(item.sortOrder),
            })),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? '관리 템플릿 저장에 실패했습니다.');
      }

      window.location.reload();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '관리 템플릿 저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-xl font-semibold text-slate-950">템플릿 목록</h2>
          <button type="button" onClick={newTemplate} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-500">
            새 템플릿
          </button>
        </div>
        <div className="space-y-2 p-4">
          {templates.map((template) => {
            const isSelected = template.id === selectedTemplateId;
            const items = itemMapByTemplate[template.id] ?? [];

            return (
              <button
                type="button"
                key={template.id}
                onClick={() => editTemplate(template)}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  isSelected ? 'border-slate-950 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                <p className="font-semibold">{template.name}</p>
                <p className={`mt-1 text-xs ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>{careCategoryName(template.care_category)}</p>
                <p className={`mt-2 text-xs ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                  {template.status} · 기록항목 {items.length}개
                </p>
              </button>
            );
          })}
          {templates.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">등록된 템플릿이 없습니다.</p> : null}
        </div>
      </section>

      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="border-b border-slate-200 pb-5">
          <p className="text-sm font-semibold text-slate-500">{selectedTemplateId ? '템플릿 수정' : '템플릿 등록'}</p>
          <h2 className="mt-1 text-2xl font-semibold text-slate-950">관리 템플릿 설정</h2>
        </div>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            템플릿 이름
            <input
              type="text"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              required
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            관리 항목
            <select
              value={form.careCategory}
              onChange={(event) => setForm((current) => ({ ...current, careCategory: event.target.value }))}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
            >
              {careCategories.map((category) => (
                <option key={category.code} value={category.code}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            상태
            <select
              value={form.status}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
            >
              <option value="active">active</option>
              <option value="inactive">inactive</option>
              <option value="deprecated">deprecated</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            정렬순서
            <input
              type="number"
              value={form.sortOrder}
              onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
            />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isSystemDefault}
              onChange={(event) => setForm((current) => ({ ...current, isSystemDefault: event.target.checked }))}
              className="h-4 w-4"
            />
            시스템 기본 템플릿
          </label>
        </section>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          설명
          <textarea
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            className="mt-2 min-h-[84px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
          />
        </label>

        <section className="mt-8">
          <h3 className="text-lg font-semibold text-slate-950">기록 항목 기본 설정</h3>
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-3 py-3 font-semibold">사용</th>
                  <th className="px-3 py-3 font-semibold">기록항목</th>
                  <th className="px-3 py-3 font-semibold">값 유형</th>
                  <th className="px-3 py-3 font-semibold">단위</th>
                  <th className="px-3 py-3 font-semibold">주기</th>
                  <th className="px-3 py-3 font-semibold">기준</th>
                  <th className="px-3 py-3 font-semibold">필수</th>
                  <th className="px-3 py-3 font-semibold">제출</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {form.items.map((item) => {
                  const recordItem = recordItems.find((candidate) => candidate.code === item.recordItemCode);

                  return (
                    <tr key={item.recordItemCode} className={item.enabled ? 'bg-white' : 'bg-slate-50 text-slate-400'}>
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(event) => updateItem(item.recordItemCode, { enabled: event.target.checked })}
                          className="h-4 w-4"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-slate-800">{recordItem?.name ?? item.recordItemCode}</p>
                        <input
                          type="text"
                          value={item.itemLabel}
                          onChange={(event) => updateItem(item.recordItemCode, { itemLabel: event.target.value })}
                          className="mt-2 w-36 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={item.valueTypeCode}
                          onChange={(event) => updateItem(item.recordItemCode, { valueTypeCode: event.target.value })}
                          className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                        >
                          <option value="">-</option>
                          {valueTypes.map((valueType) => (
                            <option key={valueType.code} value={valueType.code}>
                              {valueType.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={item.unitCode}
                          onChange={(event) => updateItem(item.recordItemCode, { unitCode: event.target.value })}
                          className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                        >
                          <option value="">-</option>
                          {units.map((unit) => (
                            <option key={unit.code} value={unit.code}>
                              {unit.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={item.scheduleCode}
                          onChange={(event) => updateItem(item.recordItemCode, { scheduleCode: event.target.value })}
                          className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                        >
                          <option value="">-</option>
                          {schedules.map((schedule) => (
                            <option key={schedule.code} value={schedule.code}>
                              {schedule.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={item.referenceRangeCode}
                          onChange={(event) => updateItem(item.recordItemCode, { referenceRangeCode: event.target.value })}
                          className="w-32 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                        >
                          <option value="">-</option>
                          {referenceRanges.map((range) => (
                            <option key={range.code} value={range.code}>
                              {range.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={item.isRequired}
                          onChange={(event) => updateItem(item.recordItemCode, { isRequired: event.target.checked })}
                          className="h-4 w-4"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={item.defaultIncludeInSubmit}
                          onChange={(event) => updateItem(item.recordItemCode, { defaultIncludeInSubmit: event.target.checked })}
                          className="h-4 w-4"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="mt-6 w-full rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? '저장 중...' : '관리 템플릿 저장'}
        </button>

        {message ? <p className="mt-4 text-sm text-rose-600">{message}</p> : null}
      </form>
    </div>
  );
}
