import Legal from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata = { title: `Privacy policy – ${SITE.name}` };
export default function Page() {
  return (<Legal title="Privacy policy">
    <h2>What we collect</h2><p>Your email address and login details (handled by Supabase), your order history, and payment status and reference numbers sent to us by Razorpay.</p>
    <h2>What we don’t collect</h2><p>Card numbers, UPI PINs and bank details go directly to Razorpay and never reach our servers.</p>
    <h2>How we use it</h2><p>To create your account, process orders, give you access to your downloads and send order emails. We do not sell your data or send marketing emails without your permission.</p>
    <h2>Services we use</h2><p>Supabase (accounts and database), Razorpay (payments), Resend (order emails) and Netlify (hosting). Each processes data only to provide its service.</p>
    <h2>Your choices</h2><p>You can ask us to show, correct or delete your data by emailing <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. We keep order records as long as required for tax and accounting.</p>
  </Legal>);
}
