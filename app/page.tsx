'use client';

import { useMemo, useState } from 'react';

type DevMenuItem = {
  title: string;
  description: string;
  path: string;
};

type DevMenuGroup = {
  title: string;
  description: string;
  items: DevMenuItem[];
};

const menuGroups: DevMenuGroup[] = [
  {
    title: '환자용',
    description: '로컬 건강기록 입력, 조회, 그래프, 병원 제출 흐름',
    items: [
      {
        title: '환자 홈',
        description: '환자 주요 기능 진입',
        path: '/patient',
      },
      {
        title: '환자 등록',
        description: '기본 인적사항, 관리 항목, 다니는 병원 등록',
        path: '/patient/register',
      },
      {
        title: '기록 목록',
        description: '저장된 건강기록 확인',
        path: '/patient/records',
      },
      {
        title: '새 기록 입력',
        description: '혈압, 혈당, 체중, 복약, 증상 입력',
        path: '/patient/records/new',
      },
      {
        title: '그래프',
        description: '최근 건강기록 추세 확인',
        path: '/patient/charts',
      },
      {
        title: '병원 제출',
        description: 'QR 제출 또는 세션 URL 입력',
        path: '/patient/submit',
      },
      {
        title: '제출 이력',
        description: '병원 제출 기록 확인',
        path: '/patient/history',
      },
    ],
  },
  {
    title: '병원용',
    description: '병원 등록, 로그인, QR 수신, 제출 기록 확인 흐름',
    items: [
      {
        title: '병원 홈',
        description: '병원 주요 기능 진입',
        path: '/hospital',
      },
      {
        title: '병원 등록',
        description: '공공데이터 검색 후 병원 계정 등록',
        path: '/hospital/register',
      },
      {
        title: '병원 로그인',
        description: 'Supabase Auth 기반 로그인',
        path: '/hospital/login',
      },
      {
        title: '환자 기록 받기',
        description: 'QR 세션 생성 및 수신 대기',
        path: '/hospital/receive',
      },
      {
        title: '환자관리',
        description: '후보 환자 확인 및 우리병원 환자 연결 관리',
        path: '/hospital/patients',
      },
    ],
  },
  {
    title: '관리자용',
    description: '시스템 운영관리자가 병원, 환자 메타, 제출 세션을 확인하는 화면',
    items: [
      {
        title: '운영관리자 홈',
        description: '전체 운영 지표와 관리 메뉴',
        path: '/admin',
      },
      {
        title: '기준정보 관리',
        description: '관리 항목, 기록 항목, 단위, 기록 주기 코드 관리',
        path: '/admin/reference-codes',
      },
      {
        title: '관리 템플릿 설정',
        description: '관리 항목별 기본 기록항목과 주기 설정',
        path: '/admin/care-templates',
      },
      {
        title: '병원 관리',
        description: '등록 병원, 병원 사용자 수, 연결 환자 수',
        path: '/admin/hospitals',
      },
      {
        title: '환자 메타 관리',
        description: '환자 목록, 사용 상태, 병원 연결, 관리 항목',
        path: '/admin/patients',
      },
      {
        title: '제출 세션 모니터링',
        description: 'QR 세션 상태와 임시 제출 데이터 생성 여부',
        path: '/admin/submit-sessions',
      },
    ],
  },
];

export default function HomePage() {
  const firstItem = menuGroups[0].items[0];
  const [selectedPath, setSelectedPath] = useState(firstItem.path);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    환자용: true,
    병원용: true,
    관리자용: true,
  });

  const selectedItem = useMemo(() => {
    for (const group of menuGroups) {
      const item = group.items.find((candidate) => candidate.path === selectedPath);
      if (item) {
        return item;
      }
    }

    return firstItem;
  }, [firstItem, selectedPath]);

  return (
    <main className="flex min-h-screen bg-slate-100 text-slate-900">
      <aside className="flex h-screen w-[360px] shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <p className="text-sm font-semibold text-slate-500">Health Diary MVP</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">개발 화면 메뉴</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            개발과 테스트 중 필요한 화면을 왼쪽에서 고르고, 오른쪽에서 바로 확인합니다.
          </p>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
          {menuGroups.map((group) => (
            <section key={group.title}>
              <button
                type="button"
                onClick={() =>
                  setOpenGroups((current) => ({
                    ...current,
                    [group.title]: !current[group.title],
                  }))
                }
                className="flex w-full items-center justify-between gap-3 rounded-lg bg-slate-100 px-4 py-3 text-left transition hover:bg-slate-200"
                aria-expanded={openGroups[group.title]}
              >
                <span>
                  <span className="block text-base font-semibold text-slate-950">{group.title}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">{group.description}</span>
                </span>
                <span className="shrink-0 text-lg font-semibold text-slate-500">{openGroups[group.title] ? '−' : '+'}</span>
              </button>

              {openGroups[group.title] ? (
                <div className="mt-3 space-y-2">
                  {group.items.map((item) => {
                    const isSelected = selectedPath === item.path;

                    return (
                      <button
                        type="button"
                        key={item.path}
                        onClick={() => setSelectedPath(item.path)}
                        className={`w-full rounded-lg border px-4 py-3 text-left transition ${
                          isSelected
                            ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-sm font-semibold">{item.title}</span>
                        <span className={`mt-1 block text-xs leading-5 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.description}
                        </span>
                        <span className={`mt-2 block text-xs ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>{item.path}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </section>
          ))}
        </nav>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[76px] items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">현재 화면</p>
            <h2 className="truncate text-xl font-semibold text-slate-950">{selectedItem.title}</h2>
          </div>
          <a
            href={selectedItem.path}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
          >
            새 탭에서 열기
          </a>
        </header>

        <div className="flex-1 bg-slate-200 p-4">
          <div className="h-full overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
            <iframe key={selectedPath} src={selectedPath} title={selectedItem.title} className="h-full w-full" />
          </div>
        </div>
      </section>
    </main>
  );
}
