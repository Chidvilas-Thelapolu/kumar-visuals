import Legal from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata = { title: `Delivery policy – ${SITE.name}` };
export default function Page() {
  return (<Legal title="Shipping and delivery policy">
    <p>{SITE.name} sells digital products only. Nothing is shipped.</p>
    <h2>How you receive your order</h2><p>As soon as Razorpay confirms your payment (usually within seconds), the download button appears on your order page and in My purchases. We also email you a confirmation.</p>
    <h2>Delays</h2><p>If your payment is still pending, files unlock automatically once it clears. If nothing has unlocked an hour after a successful payment, email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> with your order reference.</p>
    <h2>Re-downloading</h2><p>Your purchases stay in your account. Sign in with the same email to download them again at no cost.</p>
  </Legal>);
}
