# MICTEN – Technical Service Marketplace

React + Vite + Tailwind CSS frontend with Supabase (PostgreSQL, Auth, Row Level Security, Storage). Deployed to GitHub Pages with GitHub Actions.

## 1. Set up Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste `supabase/migrations/001_schema.sql`, and run it. It creates all tables, security rules (RLS), the commission trigger, the avatar storage bucket, the service list and your three sample technicians (Ram Prasad, Bhola, Krishna, marked "Sample profile · Pending verification").
3. **Authentication → Providers → Email:** keep email sign-up on. For quick testing you may turn off "Confirm email".
4. **Authentication → URL Configuration:** set the Site URL to your GitHub Pages address.
5. **Project Settings → API:** copy the Project URL and the `anon` public key.

## 2. Run locally
```bash
cp .env.example .env.local   # paste your URL and anon key
npm install
npm run dev
```

## 3. Create your admin account
Register normally on the site, then run this in the SQL Editor (use your email):
```sql
update profiles set role = 'admin' where email = 'you@example.com';
```
Nobody can become admin from the sign-up form. Log out and in again, and the Admin dashboard opens.

## 4. Deploy to GitHub Pages
1. Push this folder to a GitHub repository (branch `main`).
2. **Settings → Secrets and variables → Actions:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. **Settings → Pages → Source:** choose **GitHub Actions**.
4. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds and publishes the site.

The app uses `#` routes, so every page works on GitHub Pages without extra setup.

## Security notes
- The anon key is meant to be public. The data is protected by Row Level Security in the SQL file. **Never** put the `service_role` key in this project or in GitHub secrets for the frontend.
- Passwords are handled by Supabase Auth and are never stored in plain text.
- Customers see only their own bookings. Technicians see only bookings assigned to them. Only admins can approve technicians or change commission settings.
- "Verified by Micten" appears only after an admin approves a technician. Sample technicians show "Pending verification".

## Commission
The default rate is in `admin_settings` (10%), and each service can override it from the Admin dashboard. When a booking is marked **Completed** with a service amount, a database trigger records the commission, the technician's earnings and the rate used.

## Not built yet
Customer/review/complaint management screens, website content management, editing the service list in the UI (use the Supabase table editor), payment gateways (eSewa, Khalti), email or SMS notifications, and policy pages. Add real Privacy Policy, Terms and social links before launch.
