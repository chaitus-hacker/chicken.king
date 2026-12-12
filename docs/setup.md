# Setup

1. Add the Supabase URL and Publishable key to `.env.local`. Add the server-only `SUPABASE_SERVICE_ROLE_KEY` there too; never prefix it with `NEXT_PUBLIC_` or expose it in the browser.
2. In Supabase Authentication, enable Email and Google. Turn off **Confirm email** for mobile-password customers, and add `http://localhost:3000/auth/callback` to the Google provider redirect URLs.
3. Run every SQL migration in `supabase/migrations` in timestamp order in the Supabase SQL Editor.
4. Run `npm run dev`, then open `http://localhost:3000`.

Customer mobile numbers are converted to `10-digit-number@bismillah.shop.local` for Supabase Auth. Passwords are sent only to Supabase Auth and are never stored in this app's tables.

Create the owner email/password account in Supabase Authentication, then run `update public.profiles set role = 'owner' where email = 'YOUR_OWNER_EMAIL';` in the SQL Editor. Sign in at `/auth/owner`. Owners can create worker accounts at `/admin/workers`.

Set the real shop UPI ID and payee name in the `settings` row before accepting payments. The current Supabase project has a temporary test menu: Chicken Curry Cut ₹160/500 g, Boneless Chicken ₹240/500 g, and Chicken Wings ₹170/500 g. Replace these sample prices before accepting real orders. Owners can update today's prices and stock at `/admin/prices`; on a fresh project, add categories and products there first.
