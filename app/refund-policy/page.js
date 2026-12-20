import Legal from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata = { title: `Refund and cancellation policy – ${SITE.name}` };
export default function Page() {
  return (<Legal title="Refund and cancellation policy">
    <p>Because our products are digital files that are delivered instantly, orders cannot be cancelled once the files have been unlocked, and we don’t offer refunds for change of mind.</p>
    <h2>When we do refund</h2>
    <ul>
      <li>You were charged twice for the same order.</li>
      <li>You paid but the files never unlocked and we can’t fix it within 48 hours.</li>
      <li>The file is broken or doesn’t match the description, and we can’t provide a working version.</li>
    </ul>
    <h2>How to ask</h2><p>Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> within 7 days of purchase with your order reference. We reply within 2 working days.</p>
    <h2>Timing</h2><p>Approved refunds go back to the original payment method through Razorpay within 5–7 working days. Failed payments where money was deducted are reversed automatically by your bank, usually within 5–7 working days.</p>
  </Legal>);
}
