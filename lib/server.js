import { createClient } from '@supabase/supabase-js';

// Created on first use (not at import time) so `next build` never crashes
// when an env variable is missing, and so serverless functions reuse one client.
let _admin;
export function getAdmin() {
  if (!_admin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY');
    _admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return _admin;
}

export async function getUser(req) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t) return null;
  const { data } = await getAdmin().auth.getUser(t);
  return data?.user || null;
}

export const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Wraps a route so an unexpected error returns clean JSON instead of an HTML 500 page.
export const safe = fn => async (...args) => {
  try { return await fn(...args); }
  catch (e) { console.error(e); return json({ error: 'Something went wrong on our side. Please try again in a minute.' }, 500); }
};
