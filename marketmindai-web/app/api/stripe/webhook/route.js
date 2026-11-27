import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { stripe, planForPrice } from '@/lib/stripe';

export const runtime = 'nodejs';

// Stripe calls this whenever a subscription starts, changes or ends. It is the only thing that sets a person's plan.
export async function POST(request) {
  const signature = request.headers.get('stripe-signature');
  const raw = await request.text();

  let event;
  try {
    event = stripe().webhooks.constructEvent(raw, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response('Bad signature', { status: 400 });
  }

  const admin = createAdminClient();

  async function apply(sub) {
    const priceId = sub.items?.data?.[0]?.price?.id;
    const active = ['active', 'trialing', 'past_due'].includes(sub.status);
    const plan = active ? planForPrice(priceId) || 'free' : 'free';
    const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
    const { error } = await admin
      .from('profiles')
      .update({ plan, stripe_subscription_id: active ? sub.id : null })
      .eq('stripe_customer_id', customer);
    if (error) throw new Error(error.message);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.mode === 'subscription' && session.subscription) {
          const sub = await stripe().subscriptions.retrieve(session.subscription);
          await apply(sub);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await apply(event.data.object);
        break;
      default:
        break;
    }
  } catch (e) {
    // A non-200 response makes Stripe retry later.
    return new Response('Handler error', { status: 500 });
  }

  return NextResponse.json({ received: true });
}
