import Legal from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata = { title: `Contact – ${SITE.name}` };
export default function Page() {
  return (<Legal title="Contact us">
    <p>Questions about an order, a download or a refund? Reach us here and we usually reply within 24 hours.</p>
    <h2>Email</h2><p><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
    {SITE.phone && <><h2>Phone</h2><p>{SITE.phone}</p></>}
    <h2>Instagram</h2><p><a href={`https://instagram.com/${SITE.instagram}`}>@{SITE.instagram}</a></p>
    <h2>Business</h2><p>{SITE.name}, run by {SITE.owner}, {SITE.city}.</p>
    <p>When writing about an order, include the order reference from your confirmation email or the My purchases page.</p>
  </Legal>);
}
