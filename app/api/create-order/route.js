import { admin, getUser } from '@/lib/server';
import { rzp } from '@/lib/payments';
export async function POST(req) {
  const user = await getUser(req);
  if (!user) return Response.json({ error: 'Login required' }, { status: 401 });
  const { ids } = await req.json();
  const { data: owned } = await admin.from('purchases').select('product_id').eq('user_id', user.id);
  const have = new Set((owned || []).map(o => o.product_id));
  const { data: items } = await admin.from('products').select('id,price_inr').in('id', ids || []);
  const buy = (items || []).filter(p => !have.has(p.id));
  if (!buy.length) return Response.json({ error: 'You already own these or the cart is empty' }, { status: 400 });
  const amount = buy.reduce((s, p) => s + p.price_inr, 0); // price from DB only, never the browser
  const want = buy.map(p => p.id).sort().join(',');
  // Duplicate protection: reuse an unpaid order for the same items instead of creating another.
  const { data: open } = await admin.from('orders').select('*').eq('user_id', user.id).eq('status', 'created');
  const reuse = (open || []).find(o => o.amount === amount && [...o.product_ids].sort().join(',') === want);
  if (reuse) return Response.json({ order_id: reuse.razorpay_order_id, amount: amount * 100, key: process.env.RAZORPAY_KEY_ID, email: user.email });
  const order = await rzp.orders.create({ amount: amount * 100, currency: 'INR', receipt: 'kv_' + Date.now() });
  await admin.from('orders').insert({ razorpay_order_id: order.id, user_id: user.id, user_email: user.email, product_ids: buy.map(p => p.id), amount });
  return Response.json({ order_id: order.id, amount: order.amount, key: process.env.RAZORPAY_KEY_ID, email: user.email });
}
