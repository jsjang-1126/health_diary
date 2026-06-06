import { NextResponse } from 'next/server';
import { getHospitalAuthContext } from '@/lib/supabase/hospitalAuth';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id');

  if (!sessionId) {
    return NextResponse.json({ error: 'session_id is required' }, { status: 400 });
  }

  const auth = await getHospitalAuthContext(request);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const dataResult = await auth.supabase
    .from('submitted_health_data')
    .select('*')
    .eq('session_id', sessionId)
    .eq('hospital_id', auth.hospitalId)
    .maybeSingle();

  if (dataResult.error) {
    return NextResponse.json({ error: dataResult.error.message }, { status: 500 });
  }

  if (!dataResult.data) {
    return NextResponse.json({ error: 'submitted data not found' }, { status: 404 });
  }

  return NextResponse.json(dataResult.data);
}
