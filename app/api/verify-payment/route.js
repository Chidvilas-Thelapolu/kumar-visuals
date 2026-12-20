import crypto from 'crypto';
import { admin, getUser } from '@/lib/server';
import { rzp, markPaid, markFailed, logEvent } from '@/lib/payments';
// Called by the browser after the Razorpay popup, but the browser's word is never enough:
// we check the signature AND ask Razorpay's API for the payment's real status and amount.
export async function POST(req) {
  const user = await getUser(req);
  if (!user) return Response.json({ error: 'Login required' }, { status: 401 });
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = await req.json();
  const { data: order } = await admin.from('orders').select('user_id').eq('razorpay_order_id', oid).single();
  if (!order || order.user_id !== user.id) return Response.json({ error: 'Order not found' }, { status: 404 });
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(oid + '|' + pid).digest('hex');
  if (expected !== sig) { await logEvent(oid, pid, 'verify', 'bad_signature'); return Response.json({ error: 'Invalid payment signature' }, { status: 400 }); }
  const pay = await rzp.payments.fetch(pid);
  if (pay.order_id !== oid) return Response.json({ error: 'Payment does not match order' }, { status: 400 });
  if (pay.status === 'captured') { const r = await markPaid(oid, pid, pay.amount, 'verify'); return Response.json({ status: r.status }); }
  if (pay.status === 'failed') { await markFailed(oid, pid, 'verify'); return Response.json({ status: 'failed' }); }
  return Response.json({ status: 'pending' }); // authorized but not captured yet; webhook or sync will finish it
}
