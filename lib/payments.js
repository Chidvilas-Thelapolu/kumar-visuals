import crypto from 'crypto';
import Razorpay from 'razorpay';
import { getAdmin } from '@/lib/server';
import { sendEmail } from '@/lib/email';
import { SITE } from '@/lib/site';

let _rzp;
export function getRzp() {
  if (!_rzp) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw new Error('Missing Razorpay keys');
    _rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  }
  return _rzp;
}

// Constant-time comparison of two hex HMACs.
export function hmacMatches(secret, payload, signature) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function logEvent(orderId, paymentId, source, event) {
  await getAdmin().from('payment_events').insert({ razorpay_order_id: orderId, payment_id: paymentId || null, source, event });
}

// Called ONLY after server-side confirmation (webhook or Razorpay API check).
// Idempotent: a duplicate webhook or repeat verify changes nothing and sends no second email.
export async function markPaid(orderId, paymentId, amountPaise, source) {
  const admin = getAdmin();
  const { data: order } = await admin.from('orders').select('*').eq('razorpay_order_id', orderId).maybeSingle();
  if (!order) return { status: 'unknown' };
  if (Number(amountPaise) !== order.amount * 100) {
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
  const list = (prods || []).map(p => '<li>' + escapeHtml(p.title) + '</li>').join('');
  const site = process.env.URL || process.env.NEXT_PUBLIC_SITE_URL || '';
  try {
    await sendEmail(order.user_email, `Your ${SITE.name} download is ready`,
      `<p>Thanks for your purchase!</p><ul>${list}</ul>
       <p>Sign in on <a href="${site}">${SITE.name}</a> with this email, open <b>My purchases</b> and press <b>Download</b>.
       You can download again any time.</p>
       <p>Order ref: ${orderId}</p>`);
  } catch (e) { console.error('email failed', e); } // email must never undo a paid order
  return { status: 'paid' };
}

export async function markFailed(orderId, paymentId, source) {
  await getAdmin().from('orders').update({ status: 'failed', payment_id: paymentId || null })
    .eq('razorpay_order_id', orderId).eq('status', 'created');
  await logEvent(orderId, paymentId, source, 'failed');
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
