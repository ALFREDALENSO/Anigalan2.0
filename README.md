# ANIGALAN, Phase 1

## Setup
1. Create a project at supabase.com. In SQL Editor, run `supabase/schema.sql`.
2. Authentication settings: turn OFF new user sign-ups (turn on again when customer accounts are built).
3. Authentication > Users: add your admin user, copy its ID, then run
   `insert into admins values ('PASTE-USER-ID');`
4. Copy `.env.example` to `.env.local`; fill in the project URL and anon (publishable) key.
5. `npm install`, then `npm run dev`. Shop: http://localhost:3000, admin: /admin

## Go live
Push to GitHub, import into Vercel, add the two environment variables, then add anigalan.in
under Settings > Domains and set the DNS records Vercel shows at your domain registrar.

## Test
Add a product with photos; see it on the home page; edit, hide and delete it;
confirm a non-admin cannot sign in to /admin.

## Next phases
2: cart, checkout, orders, stock locking, COD. 3: Razorpay with server-side signature and
webhook verification. 4: customer accounts, order tracking, verified reviews.
5: coupons, shipping, notifications, policies, reports.

## For Razorpay (start now)
Complete merchant KYC at razorpay.com. Never commit the key secret or webhook secret.
