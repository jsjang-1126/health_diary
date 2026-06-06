import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { fallbackReferenceCodeGroups } from '@/lib/admin/referenceCodes';

type ReferenceGroupCodeRow = {
  code: string;
};

const normalizeCode = (value: unknown) => {
  return String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_');
};

const normalizeStatus = (value: unknown) => {
  const status = String(value ?? 'active').trim();
  return ['active', 'inactive', 'deprecated'].includes(status) ? status : 'active';
};

const parseMetadata = (value: unknown) => {
  if (!value) {
    return null;
  }

  if (typeof value === 'object') {
    return value;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  return JSON.parse(trimmed);
};

const getAllowedGroupCodes = async () => {
  const supabase = createSupabaseServerClient();
  const groupResult = await supabase
    .from('reference_codes')
    .select('code')
    .eq('group_code', 'REFERENCE_GROUP')
    .eq('status', 'active');

  const allowedGroupCodes = new Set<string>(fallbackReferenceCodeGroups.map((group) => group.groupCode));

  if (!groupResult.error) {
    for (const row of (groupResult.data ?? []) as ReferenceGroupCodeRow[]) {
      allowedGroupCodes.add(row.code);
    }
  }

  return { supabase, allowedGroupCodes };
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const groupCode = String(body.groupCode ?? '').trim();
    const code = normalizeCode(body.code);
    const name = String(body.name ?? '').trim();
    const description = String(body.description ?? '').trim();
    const sortOrder = Number(body.sortOrder ?? 0);
    const status = normalizeStatus(body.status);
    const metadata = parseMetadata(body.metadata);

    const { supabase, allowedGroupCodes } = await getAllowedGroupCodes();

    if (!allowedGroupCodes.has(groupCode)) {
      return NextResponse.json({ error: '기준정보 대분류가 올바르지 않습니다.' }, { status: 400 });
    }

    if (!code || !name) {
      return NextResponse.json({ error: '코드와 이름은 필수입니다.' }, { status: 400 });
    }

    const result = await supabase
      .from('reference_codes')
      .upsert(
        {
          group_code: groupCode,
          code,
          name,
          description: description || null,
          sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
          status,
          metadata,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'group_code,code' },
      )
      .select('id')
      .single();

    if (result.error) {
      return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    return NextResponse.json({ id: result.data.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '기준정보 저장 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id ?? '').trim();
    const name = String(body.name ?? '').trim();
    const description = String(body.description ?? '').trim();
    const sortOrder = Number(body.sortOrder ?? 0);
    const status = normalizeStatus(body.status);
    const metadata = parseMetadata(body.metadata);

    if (!id || !name) {
      return NextResponse.json({ error: 'ID와 이름은 필수입니다.' }, { status: 400 });
    }

    const supabase = createSupabaseServerClient();
    const result = await supabase
      .from('reference_codes')
      .update({
        name,
        description: description || null,
        sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
        status,
        metadata,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id')
      .single();

    if (result.error) {
      return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    return NextResponse.json({ id: result.data.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '기준정보 수정 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
