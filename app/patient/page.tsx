import Link from 'next/link';

export default function PatientPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-5 sm:p-8">
      <div className="mx-auto max-w-3xl rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-semibold">환자 모바일 입력</h1>
          <p className="text-slate-600">모바일에서 빠르게 측정값을 입력하고 병원 제출까지 이어지는 흐름을 만듭니다.</p>
        </div>

        <section className="mt-8 space-y-4">
          <Link href="/patient/register" className="block rounded-3xl border border-slate-300 bg-white px-5 py-5 text-center text-lg font-semibold text-slate-900 transition hover:border-slate-500">
            환자 등록하기
          </Link>

          <Link href="/patient/records/new" className="block rounded-3xl bg-slate-900 px-5 py-5 text-center text-lg font-semibold text-white transition hover:bg-slate-700">
            오늘의 측정값 기록하기
          </Link>

          <div className="grid gap-4 sm:grid-cols-3">
            <Link href="/patient/records" className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-center text-base font-medium text-slate-900 transition hover:border-slate-300">
              기록 목록
            </Link>
            <Link href="/patient/submit" className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-center text-base font-medium text-slate-900 transition hover:border-slate-300">
              병원 제출
            </Link>
            <Link href="/patient/history" className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-center text-base font-medium text-slate-900 transition hover:border-slate-300">
              제출 이력
            </Link>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-xl font-semibold">모바일 입력 우선</h2>
            <p className="mt-3 text-slate-600">이 화면은 모바일 사용자를 고려해 버튼을 크고 단순하게 구성했습니다. 입력 시 수치 입력 전용 키보드를 사용합니다.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
