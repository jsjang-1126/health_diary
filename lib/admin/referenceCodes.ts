export type ReferenceCodeGroup = {
  groupCode: string;
  groupName: string;
  description: string;
  sortOrder: number;
};

export const fallbackReferenceCodeGroups: ReferenceCodeGroup[] = [
  {
    groupCode: 'REFERENCE_GROUP',
    groupName: '대분류',
    description: '관리 항목, 기록 항목, 단위처럼 기준정보 화면의 탭이 되는 대분류입니다.',
    sortOrder: 0,
  },
  {
    groupCode: 'CARE_CATEGORY',
    groupName: '관리 항목',
    description: '당뇨 관리, 혈압 관리, 골절 회복처럼 환자에게 적용할 수첩/관리 분류입니다.',
    sortOrder: 10,
  },
  {
    groupCode: 'RECORD_ITEM',
    groupName: '기록 항목',
    description: '혈당, 수축기혈압, 복약 여부, 통증 점수처럼 실제 입력되는 항목입니다.',
    sortOrder: 20,
  },
  {
    groupCode: 'VALUE_TYPE',
    groupName: '값 유형',
    description: 'number, boolean, text, enum, scale처럼 기록 항목의 값 타입입니다.',
    sortOrder: 30,
  },
  {
    groupCode: 'UNIT',
    groupName: '단위',
    description: 'mg/dL, mmHg, kg, C, 점처럼 값 표시와 검증에 쓰는 단위입니다.',
    sortOrder: 40,
  },
  {
    groupCode: 'RECORD_SCHEDULE',
    groupName: '기록 주기',
    description: '매일, 주 1회, 일 n회, 식후 2시간처럼 기록 빈도와 시점을 정의합니다.',
    sortOrder: 50,
  },
  {
    groupCode: 'REFERENCE_RANGE',
    groupName: '기준 범위',
    description: '항목별 참고 범위, 기준 초과 표시, 주의 단계 판단에 쓰는 코드입니다.',
    sortOrder: 60,
  },
];

export const getReferenceCodeGroups = (codes: ReferenceCodeRow[]): ReferenceCodeGroup[] => {
  const groupRows = codes
    .filter((code) => code.group_code === 'REFERENCE_GROUP' && code.status === 'active')
    .map((code) => ({
      groupCode: code.code,
      groupName: code.name,
      description: code.description ?? '',
      sortOrder: code.sort_order,
    }));

  const groupMap = new Map<string, ReferenceCodeGroup>();
  for (const group of fallbackReferenceCodeGroups) {
    groupMap.set(group.groupCode, group);
  }

  for (const group of groupRows) {
    groupMap.set(group.groupCode, group);
  }

  return [...groupMap.values()].sort((left, right) => left.sortOrder - right.sortOrder || left.groupCode.localeCompare(right.groupCode));
};

export type ReferenceCodeRow = {
  id: string;
  group_code: string;
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
  status: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};
