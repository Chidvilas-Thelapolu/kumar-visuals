import Razorpay from 'razorpay';
import { admin } from '@/lib/server';
import { sendEmail } from '@/lib/email';

export const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

export async function logEvent(orderId, paymentId, source, event) {
  await admin.from('payment_events').insert({ razorpay_order_id: orderId, payment_id: paymentId || null, source, event });
}

// Called ONLY after server-side confirmation (webhook or Razorpay API check).
// Idempotent: a duplicate webhook or repeat verify changes nothing and sends no second email.
export async function markPaid(orderId, paymentId, amountPaise, source) {
  const { data: order } = await admin.from('orders').select('*').eq('razorpay_order_id', orderId).single();
  if (!order) return { status: 'unknown' };
  if (amountPaise !== order.amount * 100) {
    await admin.from('orders').update({ status: 'amount_mismatch' }).eq('razorpay_order_id', orderId).neq('status', 'paid');
    await logEvent(orderId, paymentId, source, 'amount_mismatch');
    return { status: 'amount_mismatch' };
  }
  if (order.status === 'paid') {
    if (order.payment_id && order.payment_id !== paymentId) await logEvent(orderId, paymentId, source, 'duplicate_capture'); // refund manually
    return { status: 'paid' };
  }
  // Atomic flip: only the first caller gets a row back.
  const { data: flipped } = await admin.from('orders')
    .update({ status: 'paid', payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq('razorpay_order_id', orderId).neq('status', 'paid').select('*');
  if (!flipped?.length) return { status: 'paid' };
  await admin.from('purchases').upsert(order.product_ids.map(p => ({ user_id: order.user_id, product_id: p, order_id: orderId })));
  await logEvent(orderId, paymentId, source, 'paid');
  const { data: prods } = await admin.from('products').select('title').in('id', order.product_ids);
  const list = (prods || []).map(p => '<li>' + p.title + '</li>').join('');
  await sendEmail(order.user_email, 'Your Kumar Visuals download is ready',
    `<p>Thanks for your purchase!</p><ul>${list}</ul>
     <p>Open <b>My Purchases</b> on the Kumar Visuals site, logged in with this email, and press <b>Download</b>.
     Download links expire after 60 seconds, so just press the button again if one expires.</p>
     <p>Order ref: ${orderId}</p>`);
  return { status: 'paid' };
}

export async function markFailed(orderId, paymentId, source) {
  await admin.from('orders').update({ status: 'failed', payment_id: paymentId || null }).eq('razorpay_order_id', orderId).neq('status', 'paid');
  await logEvent(orderId, paymentId, source, 'failed');
}
