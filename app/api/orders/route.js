import { admin, getUser } from '@/lib/server';
// Order history for the logged-in customer only.
export async function GET(req) {
  const user = await getUser(req);
  if (!user) return Response.json({ error: 'Login required' }, { status: 401 });
  const { data: orders } = await admin.from('orders').select('razorpay_order_id,amount,status,created_at,product_ids')
    .eq('user_id', user.id).order('created_at', { ascending: false });
  const { data: prods } = await admin.from('products').select('id,title');
  const name = Object.fromEntries((prods || []).map(p => [p.id, p.title]));
  return Response.json((orders || []).map(o => ({ ...o, titles: o.product_ids.map(i => name[i]).filter(Boolean) })));
}
