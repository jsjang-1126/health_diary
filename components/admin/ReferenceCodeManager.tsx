'use client';

import { FormEvent, useMemo, useState } from 'react';
import type { ReferenceCodeGroup, ReferenceCodeRow } from '@/lib/admin/referenceCodes';

type ReferenceCodeManagerProps = {
  groups: ReferenceCodeGroup[];
  initialCodes: ReferenceCodeRow[];
};

type CodeFormState = {
  id: string;
  groupCode: string;
  code: string;
  name: string;
  description: string;
  sortOrder: string;
  status: string;
  metadata: string;
};

const emptyForm = (groupCode: string): CodeFormState => ({
  id: '',
  groupCode,
  code: '',
  name: '',
  description: '',
  sortOrder: '0',
  status: 'active',
  metadata: '',
});

const formatMetadata = (metadata: ReferenceCodeRow['metadata']) => {
  if (!metadata || Object.keys(metadata).length === 0) {
    return '';
  }

  return JSON.stringify(metadata, null, 2);
};

export default function ReferenceCodeManager({ groups, initialCodes }: ReferenceCodeManagerProps) {
  const firstGroup = groups[0];
  const [selectedGroupCode, setSelectedGroupCode] = useState(firstGroup.groupCode);
  const [form, setForm] = useState<CodeFormState>(() => emptyForm(firstGroup.groupCode));
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedGroup = groups.find((group) => group.groupCode === selectedGroupCode) ?? firstGroup;
  const selectedCodes = useMemo(() => {
    return initialCodes
      .filter((code) => code.group_code === selectedGroupCode)
      .sort((left, right) => left.sort_order - right.sort_order || left.code.localeCompare(right.code));
  }, [initialCodes, selectedGroupCode]);

  const changeGroup = (groupCode: string) => {
    setSelectedGroupCode(groupCode);
    setForm(emptyForm(groupCode));
    setMessage(null);
  };

  const editCode = (code: ReferenceCodeRow) => {
    setForm({
      id: code.id,
      groupCode: code.group_code,
      code: code.code,
      name: code.name,
      description: code.description ?? '',
      sortOrder: String(code.sort_order),
      status: code.status,
      metadata: formatMetadata(code.metadata),
    });
    setMessage(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch('/api/admin/reference-codes', {
        method: form.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: form.id,
          groupCode: form.groupCode,
          code: form.code,
          name: form.name,
          description: form.description,
          sortOrder: Number(form.sortOrder),
          status: form.status,
          metadata: form.metadata,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? '기준정보 저장에 실패했습니다.');
      }

      window.location.reload();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '기준정보 저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {groups.map((group) => {
            const isSelected = group.groupCode === selectedGroupCode;

            return (
              <button
                type="button"
                key={group.groupCode}
                onClick={() => changeGroup(group.groupCode)}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                  isSelected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                }`}
              >
                {group.groupName}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-600">{selectedGroup.description}</p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-xl font-semibold text-slate-950">{selectedGroup.groupName} 코드 목록</h2>
          </div>

          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">코드</th>
                <th className="px-4 py-3 font-semibold">이름</th>
                <th className="px-4 py-3 font-semibold">상태</th>
                <th className="px-4 py-3 font-semibold">정렬</th>
                <th className="px-4 py-3 font-semibold">설명</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {selectedCodes.map((code) => (
                <tr key={code.id} className="cursor-pointer bg-white align-top transition hover:bg-slate-50" onClick={() => editCode(code)}>
                  <td className="px-4 py-4 font-mono text-xs text-slate-700">{code.code}</td>
                  <td className="px-4 py-4 font-semibold text-slate-950">{code.name}</td>
                  <td className="px-4 py-4 text-slate-600">{code.status}</td>
                  <td className="px-4 py-4 text-slate-600">{code.sort_order}</td>
                  <td className="px-4 py-4 text-slate-600">{code.description ?? '-'}</td>
                </tr>
              ))}
              {selectedCodes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    등록된 코드가 없습니다.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-slate-950">{form.id ? '코드 수정' : '코드 등록'}</h2>
            <button
              type="button"
              onClick={() => setForm(emptyForm(selectedGroupCode))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-500"
            >
              새 코드
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              대분류
              <input
                type="text"
                value={form.groupCode}
                readOnly
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-600"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              코드
              <input
                type="text"
                value={form.code}
                onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))}
                readOnly={Boolean(form.id)}
                required
                placeholder="예: DIABETES"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900 disabled:bg-slate-100"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              이름
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                required
                placeholder="예: 당뇨 관리"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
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
            </div>

            <label className="block text-sm font-medium text-slate-700">
              설명
              <textarea
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                className="mt-2 min-h-[88px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none focus:border-slate-900"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              메타데이터 JSON
              <textarea
                value={form.metadata}
                onChange={(event) => setForm((current) => ({ ...current, metadata: event.target.value }))}
                placeholder='예: {"unit":"mg/dL","min":70,"max":130}'
                className="mt-2 min-h-[120px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-xs text-slate-950 outline-none focus:border-slate-900"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-5 w-full rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? '저장 중...' : '저장'}
          </button>

          {message ? <p className="mt-4 text-sm text-rose-600">{message}</p> : null}
        </form>
      </section>
    </div>
  );
}
