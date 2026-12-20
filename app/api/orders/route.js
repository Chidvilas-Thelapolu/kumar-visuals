import { getAdmin, getUser, json, safe } from '@/lib/server';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Order history for the logged-in customer only.
export const GET = safe(async req => {
  const user = await getUser(req);
  if (!user) return json({ error: 'Please sign in.' }, 401);
  const admin = getAdmin();
  const { data: orders } = await admin.from('orders').select('razorpay_order_id,amount,status,created_at,product_ids')
    .eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
  const { data: prods } = await admin.from('products').select('id,title');
  const name = Object.fromEntries((prods || []).map(p => [p.id, p.title]));
  return json((orders || []).map(o => ({ ...o, titles: o.product_ids.map(i => name[i]).filter(Boolean) })));
});
