import { getAdmin, json, safe } from '@/lib/server';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = safe(async () => {
  const admin = getAdmin();
  let { data, error } = await admin.from('products').select('id,title,description,price_inr,compare_at_inr,kind').order('created_at', { ascending: false });
  if (error) ({ data } = await admin.from('products').select('id,title,description,price_inr,kind').order('created_at', { ascending: false })); // older DB without compare_at_inr
  return json(data || []);
});
