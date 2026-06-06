'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export default function HospitalLoginPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState('/hospital/receive');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const supabase = createSupabaseBrowserClient();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(params.get('next') || '/hospital/receive');
  }, []);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      setMessage('Supabase 공개 환경변수 설정이 필요합니다. NEXT_PUBLIC_SUPABASE_ANON_KEY를 확인하세요.');
      return;
    }

    setLoading(true);
    setMessage(null);

    const result = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (result.error) {
      setMessage('로그인에 실패했습니다. 이메일과 비밀번호를 확인하세요.');
      return;
    }

    router.replace(nextPath);
  };

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">병원 PC 화면</p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950">병원 로그인</h1>
          <p className="mt-3 text-slate-600">
            접수 데스크나 진료실 PC에서 QR 제출 세션을 생성하고 환자 제출 기록을 확인합니다.
          </p>

          <form onSubmit={login} className="mt-8 space-y-5">
            <label className="block text-sm font-medium text-slate-700">
              이메일
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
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
                autoComplete="current-password"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none focus:border-slate-900"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-slate-950 px-5 py-3 text-base font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          {message ? <p className="mt-4 text-sm text-rose-600">{message}</p> : null}
          {!supabase ? (
            <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
              Supabase 공개 환경변수가 비어 있어 로그인을 사용할 수 없습니다.
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-4 text-sm font-medium">
            <Link href="/hospital/register" className="text-slate-600 hover:text-slate-950">
              병원 등록
            </Link>
            <Link href="/hospital" className="text-slate-600 hover:text-slate-950">
              병원 홈으로 돌아가기
            </Link>
          </div>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-950">로그인 전 준비</h2>
          <div className="mt-5 space-y-4 text-sm text-slate-700">
            <p>Supabase Auth에 병원 직원 계정이 있어야 합니다.</p>
            <p>
              해당 Auth 사용자 ID가 `hospital_users.user_id`에 연결되어 있어야 병원 데이터에 접근할 수 있습니다.
            </p>
            <p className="rounded-xl bg-slate-100 p-4 text-slate-600">
              병원 사용자는 연결된 `hospital_id`의 제출 세션과 제출 데이터만 조회하도록 API에서 제한합니다.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
