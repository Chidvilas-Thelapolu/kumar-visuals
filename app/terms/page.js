import Legal from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata = { title: `Terms and conditions – ${SITE.name}` };
export default function Page() {
  return (<Legal title="Terms and conditions">
    <p>These terms apply when you use this website or buy from {SITE.name}, operated by {SITE.owner} ({SITE.city}). By placing an order you agree to them.</p>
    <h2>What we sell</h2><p>Digital products such as video editing templates, presets and project files. Nothing physical is shipped.</p>
    <h2>Account</h2><p>You need an account to buy so we can link your purchase to you. Keep your login details private; you are responsible for activity on your account.</p>
    <h2>Prices and payment</h2><p>Prices are in Indian Rupees (INR) and shown on the product page. Payments are processed by Razorpay. We never see or store your card or UPI details.</p>
    <h2>Licence</h2><p>When you buy a product you get a personal, non-transferable licence to use it in your own and client video projects. You may not resell, share, upload or redistribute the template files, in original or modified form.</p>
    <h2>Availability</h2><p>We aim to keep downloads available at all times but cannot guarantee uninterrupted access. If a file is unavailable, contact us and we will send it another way.</p>
    <h2>Liability</h2><p>Products are provided as described. To the extent allowed by law, our total liability for any claim is limited to the amount you paid for the product.</p>
    <h2>Changes</h2><p>We may update these terms. The version on this page at the time of your purchase applies to that purchase.</p>
    <h2>Governing law</h2><p>These terms are governed by the laws of India.</p>
    <h2>Contact</h2><p><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
  </Legal>);
}
