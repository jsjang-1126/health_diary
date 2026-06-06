'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import type { HospitalOpenDataItem } from '@/lib/hospital/openData';

export default function HospitalRegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [items, setItems] = useState<HospitalOpenDataItem[]>([]);
  const [selected, setSelected] = useState<HospitalOpenDataItem | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearching(true);
    setMessage(null);
    setSelected(null);

    try {
      const params = new URLSearchParams({ name, region });
      const response = await fetch(`/api/hospital/search?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? '병원 조회에 실패했습니다.');
      }

      setItems(data.items ?? []);
      if ((data.items ?? []).length === 0) {
        setMessage('검색 결과가 없습니다. 병원명 또는 지역을 조금 더 넓게 입력해 보세요.');
      }
    } catch (err) {
      setItems([]);
      setMessage(err instanceof Error ? err.message : '병원 조회 중 오류가 발생했습니다.');
    } finally {
      setSearching(false);
    }
  };

  const register = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selected) {
      setMessage('등록할 병원을 먼저 선택하세요.');
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/hospital/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospital: selected,
          displayName,
          email,
          password,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? '병원 등록에 실패했습니다.');
      }

      router.replace('/hospital/login');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '병원 등록 중 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10">
      <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">병원 PC 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">병원 등록</h1>
            <p className="mt-3 max-w-3xl text-slate-600">
              공공 인허가 데이터에서 병원을 검색해 선택하고, 선택한 병원의 관리번호를 병원 Key로 사용합니다.
            </p>
          </div>
          <Link href="/hospital/login" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-500">
            이미 등록된 병원 로그인
          </Link>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-6">
            <form onSubmit={search} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-xl font-semibold text-slate-950">1. 병원 검색</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  병원명
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    placeholder="예: 대한의원"
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none focus:border-slate-900"
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  지역 또는 주소 일부
                  <input
                    type="text"
                    value={region}
                    onChange={(event) => setRegion(event.target.value)}
                    required
                    placeholder="예: 문경시, 중앙로"
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none focus:border-slate-900"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={searching}
                className="mt-5 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {searching ? '조회 중...' : '병원 조회'}
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-xl font-semibold text-slate-950">2. 병원 선택</h2>
              <div className="mt-5 space-y-3">
                {items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
                    병원명과 지역을 입력해 조회하면 결과가 표시됩니다.
                  </p>
                ) : (
                  items.map((item) => (
                    <button
                      type="button"
                      key={item.managementNumber}
                      onClick={() => setSelected(item)}
                      className={`w-full rounded-xl border p-4 text-left transition ${selected?.managementNumber === item.managementNumber ? 'border-slate-950 bg-white shadow-sm' : 'border-slate-200 bg-white hover:border-slate-400'}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-semibold text-slate-950">{item.name}</p>
                          <p className="mt-1 text-sm text-slate-600">{item.roadAddress || item.lotAddress}</p>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {item.detailStatusName || item.businessStatusName}
                        </span>
                      </div>
                      <div className="mt-3 grid gap-2 text-xs text-slate-500 md:grid-cols-2">
                        <p>관리번호: {item.managementNumber}</p>
                        <p>전화번호: {item.phone || '-'}</p>
                        <p>업태: {item.businessTypeName || '-'}</p>
                        <p>진료과목: {item.departmentNames || '-'}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </section>

          <section>
            <form onSubmit={register} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-xl font-semibold text-slate-950">3. 관리자 계정 등록</h2>
              <div className="mt-5 rounded-xl bg-white p-4 text-sm text-slate-700">
                {selected ? (
                  <div className="space-y-2">
                    <p className="font-semibold text-slate-950">{selected.name}</p>
                    <p>{selected.roadAddress || selected.lotAddress}</p>
                    <p className="text-slate-500">관리번호: {selected.managementNumber}</p>
                  </div>
                ) : (
                  <p className="text-slate-500">왼쪽 목록에서 등록할 병원을 선택하세요.</p>
                )}
              </div>

              <div className="mt-5 space-y-4">
                <label className="block text-sm font-medium text-slate-700">
                  직원명
                  <input
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none focus:border-slate-900"
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  로그인 이메일
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none focus:border-slate-900"
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  비밀번호
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    minLength={6}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none focus:border-slate-900"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? '등록 중...' : '병원 등록'}
              </button>

              {message ? <p className="mt-4 text-sm text-rose-600">{message}</p> : null}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
