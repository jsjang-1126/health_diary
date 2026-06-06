import Link from 'next/link';
import { getAdminMetrics } from '@/lib/admin/metrics';

const adminMenus = [
  {
    title: '기준정보 관리',
    description: '관리 항목, 기록 항목, 단위, 기록 주기 같은 코드성 정보를 관리합니다.',
    href: '/admin/reference-codes',
  },
  {
    title: '관리 템플릿 설정',
    description: '관리 항목별 기본 기록항목, 값 유형, 단위, 기록 주기를 설정합니다.',
    href: '/admin/care-templates',
  },
  {
    title: '병원 관리',
    description: '등록된 병원과 병원 사용자, 병원별 연결 상태를 확인합니다.',
    href: '/admin/hospitals',
  },
  {
    title: '환자 메타 관리',
    description: '환자 기본 메타정보, 사용 상태, 관리 항목을 확인합니다.',
    href: '/admin/patients',
  },
  {
    title: '제출 세션 모니터링',
    description: 'QR 제출 세션 상태와 임시 제출 데이터 생성 여부를 확인합니다.',
    href: '/admin/submit-sessions',
  },
];

export default async function AdminHomePage() {
  const metrics = await getAdminMetrics();

  return (
    <main className="min-h-screen bg-slate-100 px-8 py-10 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">시스템 운영관리자 화면</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">운영관리자 홈</h1>
          <p className="mt-3 max-w-3xl leading-7 text-slate-600">
            병원, 환자 메타정보, 병원-환자 연결, QR 제출 세션을 개발 및 운영 관점에서 확인합니다. 환자 건강기록 원본은 이 화면에서 표시하지 않습니다.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">{metric.label}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{metric.value ?? '-'}</p>
              {metric.value === null ? <p className="mt-2 text-xs text-amber-700">테이블 확인 필요</p> : null}
            </div>
          ))}
        </section>

        <section className="grid gap-5 lg:grid-cols-4">
          {adminMenus.map((menu) => (
            <Link key={menu.href} href={menu.href} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-400">
              <h2 className="text-xl font-semibold text-slate-950">{menu.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{menu.description}</p>
              <p className="mt-5 text-xs font-medium text-slate-400">{menu.href}</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
