import { NextResponse } from 'next/server';
import { createRandomToken, hashToken } from '@/lib/security/token';
import { getHospitalAuthContext } from '@/lib/supabase/hospitalAuth';

export async function POST(request: Request) {
  const auth = await getHospitalAuthContext(request);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const token = createRandomToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  const sessionResult = await auth.supabase
    .from('submit_sessions')
    .insert({
      hospital_id: auth.hospitalId,
      submit_token_hash: tokenHash,
      status: 'waiting',
      expires_at: expiresAt,
      created_by: auth.userId,
    })
    .select('id, hospital_id, expires_at')
    .single();

  if (sessionResult.error) {
    return NextResponse.json({ error: sessionResult.error.message }, { status: 500 });
  }

  const session = sessionResult.data;
  const origin = new URL(request.url).origin;
  const submitUrl = `${origin}/patient/submit?session_id=${session.id}&token=${token}`;

  return NextResponse.json({
    sessionId: session.id,
    hospitalId: session.hospital_id,
    hospitalName: auth.hospitalName,
    expiresAt: session.expires_at,
    token,
    submitUrl,
  });
}
