# Kumar Visuals – setup (about 30 min)
1. **Supabase** (supabase.com, free): create project → SQL Editor → run `supabase.sql`.
   Storage → new PRIVATE bucket named `files`.
   Auth → URL Configuration → add your site URL (and http://localhost:3000).
2. **Payments**: customers pay your UPI ID / QR (already set). Put YOUR login email in ADMIN_EMAIL.
3. Copy `.env.example` to `.env.local` and fill in the values.
4. Run: `npm install` then `npm run dev` (open http://localhost:3000).
5. **Add a product**: upload your zip/preset to bucket `files`, then in Table Editor → `products` add a row
   (title, description, price_inr, kind='file', file_path='yourfile.zip').
   For a link product: kind='link', link_url='https://...'.
6. **Go live**: push to GitHub → deploy on Vercel (free) → add the same env variables → connect kumarvisuals domain.

7. **Verify payments**: open yoursite.com/admin (logged in with ADMIN_EMAIL). Check the UTR and amount in your Paytm/bank app, then press Approve.

## Login setup (email/password + Google)
1. Supabase > Authentication > Providers > **Email**: enabled (password sign-in).
   Optional: turn off "Confirm email" if you want accounts active instantly.
2. Supabase > Authentication > Providers > **Google**: enable it. You need a Google OAuth Client ID and Secret from
   console.cloud.google.com (APIs & Services > Credentials > OAuth client, type Web application).
   Authorized redirect URI in Google: https://YOUR-PROJECT.supabase.co/auth/v1/callback
3. Supabase > Authentication > URL Configuration: set Site URL to your live domain, and add http://localhost:3000 to Redirect URLs.

## Razorpay payments (automatic unlock)
1. Razorpay dashboard > Settings > API Keys: copy Key ID and Key Secret into `.env.local` (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET). Start with test keys.
2. Razorpay dashboard > Settings > Webhooks > Add new:
   - URL: https://YOUR-DOMAIN/api/razorpay-webhook
   - Secret: the same value you put in RAZORPAY_WEBHOOK_SECRET
   - Active event: payment.captured
3. Run `supabase.sql` again (it's safe; it creates missing tables only). If you already had an old `orders` table with a `utr` column, drop it first: `drop table orders;`
4. Test with a Razorpay test card/UPI, then switch to live keys once KYC is approved.

## Payment security (how it works)
- Order amounts come from the database. The browser never sends a price.
- Razorpay order is created on the server. Pay button only opens the Razorpay popup.
- After payment, the server checks the Razorpay signature and asks Razorpay's API for the real payment status and amount.
- The webhook (`payment.captured`, `payment.failed`) confirms independently, even if the browser closed.
- An order becomes PAID only after server-side confirmation, and only once. Duplicate webhooks do nothing extra.
- Unpaid, failed and mismatched orders never unlock files. Every event is logged in `payment_events`.
- Duplicate protection: an unpaid order for the same items is reused, and a second captured payment for a paid order is logged as `duplicate_capture` (refund it in Razorpay).
- Files live in a private Supabase bucket. Download links are signed and expire in 60 seconds, and are issued only to the buyer.
- Confirmation email: set RESEND_API_KEY and EMAIL_FROM (a verified sender in Resend).

Add to `.env.local`: RESEND_API_KEY, EMAIL_FROM (for example `Kumar Visuals <orders@yourdomain.com>`).
Run `supabase.sql` again. If you already had an old `orders` table, drop it first.

## Single product setup
1. Run `supabase-product.sql` in the Supabase SQL Editor (keeps one product, price ₹9).
2. Storage > bucket `files` (private): upload `30--Caption-Text-mogrt-2026-03-10-02-49-43.zip` and rename it to `30-caption-text-mogrt.zip`. Never put the zip in `public/`.
3. The poster is `public/product.jpg` and is shown on the home page.
