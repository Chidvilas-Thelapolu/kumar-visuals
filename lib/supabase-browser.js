'use client';
import { createClient } from '@supabase/supabase-js';
let _sb;
export function sb() {
  if (!_sb) _sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return _sb;
}
export async function authHeaders() {
  const { data } = await sb().auth.getSession();
  return data.session ? { Authorization: 'Bearer ' + data.session.access_token } : null;
}
