import Link from 'next/link';

export default function HospitalPage() {
  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10">
      <div className="mx-auto max-w-6xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">병원 PC 화면</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">병원 업무 홈</h1>
            <p className="mt-3 max-w-2xl text-slate-600">
              접수 데스크나 진료실 PC에서 환자 QR 제출 세션을 만들고, 제출된 건강기록을 진료 참고자료로 확인합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/hospital/register" className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-slate-500">
              병원 등록
            </Link>
            <Link href="/hospital/login" className="rounded-xl bg-slate-950 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-700">
              병원 로그인
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <Link href="/hospital/receive" className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:border-slate-400">
            <h2 className="text-xl font-semibold text-slate-950">환자 기록 받기</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">QR 제출 세션을 생성하고 수신 상태를 확인합니다.</p>
          </Link>
          <Link href="/hospital/patients" className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:border-slate-400">
            <h2 className="text-xl font-semibold text-slate-950">환자관리</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">환자가 등록한 병원 정보를 기준으로 우리병원 환자 여부를 확인합니다.</p>
          </Link>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-xl font-semibold text-slate-950">접근 제한</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">로그인한 병원 사용자는 연결된 병원의 세션과 제출 데이터만 조회합니다.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
