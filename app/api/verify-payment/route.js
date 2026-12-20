import { getAdmin, getUser, json, safe } from '@/lib/server';
import { getRzp, markPaid, markFailed, logEvent, hmacMatches } from '@/lib/payments';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Called by the browser after the Razorpay popup, but the browser's word is never enough:
// we check the signature AND ask Razorpay's API for the payment's real status and amount.
export const POST = safe(async req => {
  const user = await getUser(req);
  if (!user) return json({ error: 'Please sign in.' }, 401);
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = await req.json().catch(() => ({}));
  if (!oid || !pid) return json({ error: 'Missing payment details.' }, 400);
  const { data: order } = await getAdmin().from('orders').select('user_id').eq('razorpay_order_id', oid).maybeSingle();
  if (!order || order.user_id !== user.id) return json({ error: 'Order not found.' }, 404);
  if (!hmacMatches(process.env.RAZORPAY_KEY_SECRET, oid + '|' + pid, sig)) {
    await logEvent(oid, pid, 'verify', 'bad_signature');
    return json({ error: 'Invalid payment signature.' }, 400);
  }
  const pay = await getRzp().payments.fetch(pid);
  if (pay.order_id !== oid) return json({ error: 'Payment does not match order.' }, 400);
  if (pay.status === 'captured') { const r = await markPaid(oid, pid, pay.amount, 'verify'); return json({ status: r.status }); }
  if (pay.status === 'failed') { await markFailed(oid, pid, 'verify'); return json({ status: 'failed' }); }
  return json({ status: 'pending' }); // authorized but not captured yet; webhook or sync will finish it
});
