# Kumar Visuals

A Next.js 14 store that sells digital downloads. It uses Supabase for accounts, the database and private file storage, and Razorpay for payments. It is hosted on Netlify.

**How it runs on Netlify:** the pages are served from Netlify's CDN, and every route in `app/api/*` (create order, verify payment, webhook, downloads) runs as a Netlify serverless function. So the frontend and the backend both run from one deploy, and you don't need a separate server.

---

## 1. Supabase (free)
1. Create a project at supabase.com.
2. Open the SQL Editor and run `supabase.sql`, then `supabase-product.sql`. Both are safe to run again.
3. Go to Storage and create a **private** bucket named `files`. Upload the zip and name it exactly `30-caption-text-mogrt.zip`. Never put the zip in `public/`.
4. Under Authentication > Providers, keep **Email** on. Turning "Confirm email" off makes signup faster.
5. Google sign-in (optional): enable **Google** and paste a Client ID and Secret from console.cloud.google.com (APIs & Services > Credentials > OAuth client, Web application). Set the authorized redirect URI to `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
6. Under Authentication > URL Configuration, set **Site URL** to your Netlify URL. Add `http://localhost:3000` and `https://YOUR-SITE.netlify.app/**` to Redirect URLs.

## 2. Razorpay
1. Under Settings > API Keys, generate **Test** keys first.
2. Under Settings > Webhooks > Add new:
   - URL: `https://YOUR-SITE.netlify.app/api/razorpay-webhook`
   - Secret: any long random string. Put the same value in `RAZORPAY_WEBHOOK_SECRET`.
   - Events: `payment.captured`, `payment.failed`, `order.paid`
3. Before Razorpay activates **live** mode, it checks that your website has Contact, Terms, Privacy, Refund and Delivery pages. These pages already exist at `/contact`, `/terms`, `/privacy`, `/refund-policy` and `/delivery-policy`. **Edit `lib/site.js`** with your real support email, legal name and city first.

## 3. Run locally
```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev                  # http://localhost:3000
```

## 4. Deploy to Netlify (free plan)
1. Push this repo to GitHub.
2. In Netlify, choose Add new site > Import an existing project > pick the repo. Netlify reads `netlify.toml` and detects Next.js automatically. Leave the build settings as they are.
3. Under Site configuration > Environment variables, add every key from `.env.example` with your real values.
4. Deploy. When the build finishes, copy the `https://….netlify.app` URL into Supabase (step 1.6) and Razorpay (step 2.2).
5. Test a full purchase using Razorpay test mode: buy, pay, land on the order page, then download.
6. To go live: replace the two Razorpay keys with the `rzp_live_…` ones in Netlify, create a live-mode webhook (same URL and secret), then redeploy (Deploys > Trigger deploy).

Custom domain: go to Domain management > Add domain in Netlify, then update the URLs in Supabase and Razorpay.

**Free-plan limits worth knowing:** Netlify allows commercial use on the free plan. It has a monthly credit allowance; if you go over it, the site pauses until next month (there are no surprise bills). Functions time out after about 10 seconds, which is plenty here because each payment call takes about a second.

## Payment security (how it works)
- The server reads prices from the database. The browser never sends a price.
- The Razorpay order is created on the server.
- After payment, the server checks Razorpay's signature (constant-time compare) **and** asks Razorpay's API for the real status and amount.
- The webhook confirms the payment independently, so files unlock even if the buyer closes the tab. The order page also asks Razorpay directly, so files still unlock if the webhook is late.
- An order becomes paid only once. Duplicate webhooks do nothing, and a second capture is logged as `duplicate_capture` so you can refund it.
- Every event is logged in the `payment_events` table.
- Files sit in a private bucket. Download links are signed, expire after 2 minutes, and are given only to the buyer.
- Confirmation emails: set `RESEND_API_KEY` and `EMAIL_FROM` (a verified sender in Resend). This is optional; purchases still work without it.

## Adding another product
Upload the file to the `files` bucket. Then go to Table Editor > `products` and add a row with `title`, `description`, `price_inr`, an optional `compare_at_inr`, `kind='file'` and `file_path`. For a link product, use `kind='link'` and set `link_url`. Note that the home page currently features the newest product only.
