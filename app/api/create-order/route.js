import { getAdmin, getUser, json, safe } from '@/lib/server';
import { getRzp } from '@/lib/payments';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = safe(async req => {
  const user = await getUser(req);
  if (!user) return json({ error: 'Please sign in to buy.' }, 401);
  const body = await req.json().catch(() => ({}));
  const ids = Array.isArray(body.ids) ? body.ids.filter(i => typeof i === 'string').slice(0, 20) : [];
  if (!ids.length) return json({ error: 'Nothing selected to buy.' }, 400);
  const admin = getAdmin();
  const { data: owned } = await admin.from('purchases').select('product_id').eq('user_id', user.id);
  const have = new Set((owned || []).map(o => o.product_id));
  const { data: items } = await admin.from('products').select('id,price_inr').in('id', ids);
  const buy = (items || []).filter(p => !have.has(p.id));
  if (!buy.length) return json({ error: 'You already own this. Open My purchases to download it.' }, 400);
  const amount = buy.reduce((s, p) => s + p.price_inr, 0); // price from DB only, never the browser
  if (amount < 1) return json({ error: 'This product has no valid price yet.' }, 400);
  const want = buy.map(p => p.id).sort().join(',');
  const key = process.env.RAZORPAY_KEY_ID;
  // Duplicate protection: reuse a recent unpaid order for the same items instead of creating another.
  const since = new Date(Date.now() - 6 * 3600e3).toISOString();
  const { data: open } = await admin.from('orders').select('*').eq('user_id', user.id).eq('status', 'created').gte('created_at', since);
  const reuse = (open || []).find(o => o.amount === amount && [...o.product_ids].sort().join(',') === want);
  if (reuse) return json({ order_id: reuse.razorpay_order_id, amount: amount * 100, key, email: user.email });
  const order = await getRzp().orders.create({ amount: amount * 100, currency: 'INR', receipt: 'kv_' + Date.now(), notes: { user_id: user.id } });
  const { error } = await admin.from('orders').insert({ razorpay_order_id: order.id, user_id: user.id, user_email: user.email, product_ids: buy.map(p => p.id), amount });
  if (error) throw error;
  return json({ order_id: order.id, amount: order.amount, key, email: user.email });
});
