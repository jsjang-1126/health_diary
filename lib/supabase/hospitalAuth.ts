import { createSupabaseServerClient } from './server';

type HospitalUserRow = {
  hospital_id: string;
  role: string;
  display_name: string | null;
  hospitals: { name: string } | { name: string }[] | null;
};

export type HospitalAuthContext = {
  supabase: ReturnType<typeof createSupabaseServerClient>;
  userId: string;
  hospitalId: string;
  hospitalName: string;
  role: string;
  displayName: string | null;
};

const getHospitalName = (row: HospitalUserRow) => {
  const hospital = Array.isArray(row.hospitals) ? row.hospitals[0] : row.hospitals;
  return hospital?.name ?? '병원';
};

export const getHospitalAuthContext = async (request: Request) => {
  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice('bearer '.length).trim()
    : '';

  if (!token) {
    return { error: '로그인이 필요합니다.', status: 401 as const };
  }

  const supabase = createSupabaseServerClient();
  const userResult = await supabase.auth.getUser(token);

  if (userResult.error || !userResult.data.user) {
    return { error: '로그인 정보가 유효하지 않습니다.', status: 401 as const };
  }

  const hospitalUserResult = await supabase
    .from('hospital_users')
    .select('hospital_id, role, display_name, hospitals(name)')
    .eq('user_id', userResult.data.user.id)
    .maybeSingle<HospitalUserRow>();

  if (hospitalUserResult.error) {
    return { error: hospitalUserResult.error.message, status: 500 as const };
  }

  if (!hospitalUserResult.data) {
    return { error: '병원 사용자 연결 정보가 없습니다.', status: 403 as const };
  }

  return {
    supabase,
    userId: userResult.data.user.id,
    hospitalId: hospitalUserResult.data.hospital_id,
    hospitalName: getHospitalName(hospitalUserResult.data),
    role: hospitalUserResult.data.role,
    displayName: hospitalUserResult.data.display_name,
  } satisfies HospitalAuthContext;
};
