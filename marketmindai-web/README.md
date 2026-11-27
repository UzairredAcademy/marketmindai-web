# MarketMindAI

An AI marketing workspace. People sign up, write social posts and email campaigns with Claude in their brand voice, organise them into campaigns, schedule them on a calendar, and track results. Paid plans are sold through Stripe.

**Stack:** Next.js 14 (App Router), Supabase (sign-in and Postgres database), Anthropic API (AI writing), Stripe (subscriptions). Hosting on Vercel is the easiest route.

## What is in it

| Page | Path |
| --- | --- |
| Landing, plans | `/` |
| Sign up, sign in, password reset | `/signup`, `/login` |
| Home dashboard | `/dashboard` |
| AI content generator | `/generate` |
| Campaign manager | `/campaigns` |
| Content scheduler with calendar | `/schedule` |
| Email campaign builder (Pro and Business) | `/email` |
| Post library with filters | `/library` |
| Performance analytics | `/analytics` |
| Billing and plan management | `/billing` |
| Brand profile | `/brand` |
| Terms and privacy (placeholders) | `/terms`, `/privacy` |

## How data is protected

- Every table has Postgres row level security, so a signed-in person can only read and change their own rows, even if the app code had a bug.
- A person can edit only their brand fields on their profile. Plan, Stripe ids and usage counts are written by the server only, so nobody can upgrade themselves from the browser.
- The monthly generation limit is counted inside the database (`consume_generation`), so two quick requests cannot slip past it. A failed AI call refunds the generation.
- Plans are set only by the Stripe webhook, after Stripe has confirmed payment.
- API keys live in environment variables on the server and never reach the browser.

## Set up (about 30 minutes)

You need Node.js 18 or newer, and free accounts at Supabase, Anthropic, Stripe and Vercel.

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Supabase (database and sign-in)

1. Create a project at supabase.com.
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql` and run it.
3. Open **Project settings > API**. Copy the project URL, the `anon` key and the `service_role` key into `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). The service role key is a secret. Never share it or put it in client code.
4. Open **Authentication > URL Configuration**. Set **Site URL** to your site address (`http://localhost:3000` while testing). Add `http://localhost:3000/auth/callback` and your live address plus `/auth/callback` under **Redirect URLs**.
5. Optional: in **Authentication > Providers > Email**, keep "Confirm email" on so people must verify their address. Supabase's built-in email sender is limited to a few emails an hour. For a real launch, set up your own SMTP sender under **Authentication > SMTP Settings**.

### 3. Anthropic (AI writing)

Create an API key at console.anthropic.com and put it in `ANTHROPIC_API_KEY`. Add billing credit there, since each generation is billed to you.

The plan-to-model mapping is in `lib/plans.js` (`model` on each plan). Change it to any model your account can use, and check the current model names in Anthropic's docs.

### 4. Stripe (subscriptions)

1. In the Stripe dashboard, create two products, **Pro** at $12 and **Business** at $39, each with a recurring monthly price. Copy each price id (starts with `price_`) into `STRIPE_PRICE_PRO` and `STRIPE_PRICE_BUSINESS`. If you change the prices, update `lib/plans.js` so the pages show the same amounts.
2. Copy your secret key into `STRIPE_SECRET_KEY`. Use the **test mode** key while testing.
3. Turn on the customer portal at **Settings > Billing > Customer portal** so people can change plan, update their card and cancel.
4. Create the webhook. For local testing:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   It prints a signing secret (`whsec_...`). Put it in `STRIPE_WEBHOOK_SECRET`.
   For the live site, add an endpoint at **Developers > Webhooks** pointing to `https://YOUR-SITE/api/stripe/webhook` and select these events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Use that endpoint's signing secret.

### 5. Run it

```bash
npm run dev
```

Open http://localhost:3000, create an account, and test in this order: save a brand profile, generate a post, save it, schedule it, then upgrade using Stripe's test card `4242 4242 4242 4242` (any future date, any CVC) and confirm the plan changes.

## Put it online

1. Push this folder to a GitHub repository.
2. At vercel.com choose **Add new project** and import the repository.
3. Add every variable from `.env.example` under **Environment Variables**. Set `NEXT_PUBLIC_APP_URL` to your live address with no trailing slash.
4. Deploy, then add your custom domain under **Domains**.
5. Update Supabase **Site URL** and **Redirect URLs** (step 2.4) and the Stripe webhook (step 4) to the live address.
6. Switch Stripe to live mode: create the two prices again in live mode, replace the three Stripe variables with the live values, and add a live webhook endpoint.

## Before you open it to the public

- **Write real Terms and a Privacy policy.** `/terms` and `/privacy` are placeholders. The privacy policy should say that data is stored with Supabase, prompts are processed by Anthropic, and payments are handled by Stripe. Have a lawyer review both.
- **Check your costs.** Free plan users cost you the AI usage of 10 generations each. Business is "unlimited", so consider adding a fair-use cap in `lib/plans.js` (for example 2,000 a month) before you launch.
- **Rate limiting.** The monthly limits stop overuse, but add a rate limiter (for example Upstash or Vercel's firewall) on `/api/generate` and the auth pages to guard against abuse.
- **Email sending.** The email builder drafts, previews and exports HTML. It does not send email. To send, connect a sender such as Resend or Postmark and export to it.
- **Publishing posts.** Scheduling is a planning calendar. Posts are not published to Instagram, X, LinkedIn or Facebook automatically. Engagement rates are entered by hand. Connecting those platforms needs each platform's developer approval.
- **Backups.** Supabase paid plans include daily backups. Turn them on before you have paying customers.

## Project layout

```
app/
  (app)/            signed-in pages, each with a server page and a client component
  api/generate      AI writing, plan limits and usage counting
  api/stripe/       checkout, billing portal, webhook
  actions.js        server actions for saving data (validated, row-level secured)
  auth/             email link callback and sign out
lib/
  plans.js          plan tiers, limits, models
  supabase/         browser, server, admin and middleware clients
  stripe.js         Stripe helpers
supabase/schema.sql database tables, security rules, usage functions
middleware.js       keeps people signed in and protects pages
```

This code was written without being run, because the build environment had no network access to install packages. Expect to fix small issues on the first `npm run dev`, and test every page with a test account before launch.
