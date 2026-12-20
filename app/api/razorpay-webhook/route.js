import { markPaid, markFailed, hmacMatches } from '@/lib/payments';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Razorpay calls this independently of the browser. Works even if the customer closed the window.
export async function POST(req) {
  const raw = await req.text();
  if (!hmacMatches(process.env.RAZORPAY_WEBHOOK_SECRET, raw, req.headers.get('x-razorpay-signature'))) {
    return new Response('bad signature', { status: 400 });
  }
  try {
    const ev = JSON.parse(raw);
    const p = ev.payload?.payment?.entity;
    if (p?.order_id) {
      if (ev.event === 'payment.captured' || ev.event === 'order.paid') await markPaid(p.order_id, p.id, p.amount, 'webhook');
      if (ev.event === 'payment.failed') await markFailed(p.order_id, p.id, 'webhook');
    }
    return new Response('ok');
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 500 }); // Razorpay retries on non-2xx
  }
}
