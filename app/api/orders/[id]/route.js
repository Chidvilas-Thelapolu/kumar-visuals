import { getAdmin, getUser, json, safe } from '@/lib/server';
import { getRzp, markPaid, logEvent } from '@/lib/payments';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function ownOrder(req, id) {
  const user = await getUser(req);
  if (!user) return { err: json({ error: 'Please sign in.' }, 401) };
  const { data: order } = await getAdmin().from('orders').select('*').eq('razorpay_order_id', id).maybeSingle();
  if (!order || order.user_id !== user.id) return { err: json({ error: 'Order not found.' }, 404) };
  return { order };
}
// GET: order status + items for the order page (download buttons only when status is paid).
export const GET = safe(async (req, { params }) => {
  const { order, err } = await ownOrder(req, params.id); if (err) return err;
  const { data: prods } = await getAdmin().from('products').select('id,title,kind').in('id', order.product_ids);
  return json({ id: order.razorpay_order_id, status: order.status, amount: order.amount, created_at: order.created_at, items: prods || [] });
});
// POST: "sync" - asks Razorpay directly whether this order was paid (works even without the webhook).
export const POST = safe(async (req, { params }) => {
  const { order, err } = await ownOrder(req, params.id); if (err) return err;
  if (order.status === 'paid') return json({ status: 'paid' });
  const list = await getRzp().orders.fetchPayments(order.razorpay_order_id);
  const cap = (list.items || []).find(p => p.status === 'captured');
  if (cap) { const r = await markPaid(order.razorpay_order_id, cap.id, cap.amount, 'sync'); return json({ status: r.status }); }
  await logEvent(order.razorpay_order_id, null, 'sync', 'not_paid_yet');
  return json({ status: order.status });
});
