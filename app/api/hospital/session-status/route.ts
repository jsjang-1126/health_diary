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

  const sessionResult = await auth.supabase
    .from('submit_sessions')
    .select('id, status, expires_at, submitted_at, viewed_at')
    .eq('id', sessionId)
    .eq('hospital_id', auth.hospitalId)
    .maybeSingle();

  if (sessionResult.error) {
    return NextResponse.json({ error: sessionResult.error.message }, { status: 500 });
  }

  if (!sessionResult.data) {
    return NextResponse.json({ error: 'session not found' }, { status: 404 });
  }

  return NextResponse.json(sessionResult.data);
}
