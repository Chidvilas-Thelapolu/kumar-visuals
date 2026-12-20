import crypto from 'crypto';
import { markPaid, markFailed } from '@/lib/payments';
// Razorpay calls this independently of the browser. Works even if the customer closed the window.
export async function POST(req) {
  const raw = await req.text();
  const sig = req.headers.get('x-razorpay-signature') || '';
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');
  if (expected !== sig) return new Response('bad signature', { status: 400 });
  const ev = JSON.parse(raw);
  const p = ev.payload?.payment?.entity;
  if (ev.event === 'payment.captured' && p) await markPaid(p.order_id, p.id, p.amount, 'webhook');
  if (ev.event === 'payment.failed' && p) await markFailed(p.order_id, p.id, 'webhook');
  return new Response('ok');
}
