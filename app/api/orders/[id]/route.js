import { admin, getUser } from '@/lib/server';
import { rzp, markPaid, logEvent } from '@/lib/payments';
async function ownOrder(req, id) {
  const user = await getUser(req);
  if (!user) return { err: Response.json({ error: 'Login required' }, { status: 401 }) };
  const { data: order } = await admin.from('orders').select('*').eq('razorpay_order_id', id).single();
  if (!order || order.user_id !== user.id) return { err: Response.json({ error: 'Not found' }, { status: 404 }) };
  return { order };
}
// GET: order status + items for the success page (download buttons only when status is paid).
export async function GET(req, { params }) {
  const { order, err } = await ownOrder(req, params.id); if (err) return err;
  const { data: prods } = await admin.from('products').select('id,title,kind').in('id', order.product_ids);
  return Response.json({ id: order.razorpay_order_id, status: order.status, amount: order.amount, items: prods || [] });
}
// POST: "sync" - asks Razorpay directly whether this order was paid (no webhook needed).
export async function POST(req, { params }) {
  const { order, err } = await ownOrder(req, params.id); if (err) return err;
  if (order.status === 'paid') return Response.json({ status: 'paid' });
  const list = await rzp.orders.fetchPayments(order.razorpay_order_id);
  const cap = (list.items || []).find(p => p.status === 'captured');
  if (cap) { const r = await markPaid(order.razorpay_order_id, cap.id, cap.amount, 'sync'); return Response.json({ status: r.status }); }
  await logEvent(order.razorpay_order_id, null, 'sync', 'not_paid_yet');
  return Response.json({ status: order.status });
}
