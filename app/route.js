import { NextResponse } from 'next/server';
import { publicDb } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// Called once a day by Vercel Cron (see vercel.json) so the free Supabase
// project always has activity and is never paused for inactivity.
// It only reads one row; it changes nothing.
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const { error } = await publicDb().from('vendors').select('id').limit(1);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
