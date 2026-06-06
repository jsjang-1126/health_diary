import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { hashToken } from '@/lib/security/token';

export async function POST(request: Request) {
  const body = await request.json();
  const sessionId = String(body.sessionId ?? '');
  const token = String(body.token ?? '');
  const records = body.records ?? null;
  const submitOptions = body.submitOptions ?? null;
  const patientSummary = body.patientSummary ?? null;
  const summary = body.summary ?? null;

  if (!sessionId || !token || !records) {
    return NextResponse.json({ error: 'sessionId, token, and records are required' }, { status: 400 });
  }

  const supabase = createSupabaseServerClient();
  const sessionResult = await supabase
    .from('submit_sessions')
    .select('id, submit_token_hash, status, expires_at, hospital_id')
    .eq('id', sessionId)
    .single();

  if (sessionResult.error) {
    return NextResponse.json({ error: sessionResult.error.message }, { status: 500 });
  }

  const session = sessionResult.data;

  if (!session) {
    return NextResponse.json({ error: 'session not found' }, { status: 404 });
  }

  if (session.status !== 'waiting') {
    return NextResponse.json({ error: 'session is not available for submission' }, { status: 409 });
  }

  if (new Date(session.expires_at) < new Date()) {
    return NextResponse.json({ error: 'session has expired' }, { status: 410 });
  }

  if (hashToken(token) !== session.submit_token_hash) {
    return NextResponse.json({ error: 'invalid token' }, { status: 401 });
  }

  const existingResult = await supabase
    .from('submitted_health_data')
    .select('id')
    .eq('session_id', sessionId)
    .maybeSingle();

  if (existingResult.error) {
    return NextResponse.json({ error: existingResult.error.message }, { status: 500 });
  }

  if (existingResult.data) {
    return NextResponse.json({ error: 'record already submitted for this session' }, { status: 409 });
  }

  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  const insertResult = await supabase
    .from('submitted_health_data')
    .insert({
      session_id: sessionId,
      hospital_id: session.hospital_id,
      patient_summary: patientSummary,
      submit_options: submitOptions,
      records,
      summary,
      expires_at: expiresAt,
    })
    .select('*')
    .single();

  if (insertResult.error) {
    return NextResponse.json({ error: insertResult.error.message }, { status: 500 });
  }

  const updateResult = await supabase
    .from('submit_sessions')
    .update({ status: 'submitted', submitted_at: new Date().toISOString() })
    .eq('id', sessionId);

  if (updateResult.error) {
    return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, submittedData: insertResult.data });
}
