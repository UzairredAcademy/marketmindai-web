import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { stripe, priceFor, appUrl } from '@/lib/stripe';

// Starts a Stripe Checkout session for the Pro or Business plan.
export async function POST(request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { plan } = await request.json().catch(() => ({}));
  const price = priceFor(plan);
  if (!price) return NextResponse.json({ error: 'Unknown plan.' }, { status: 400 });

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (profile?.stripe_subscription_id) {
    return NextResponse.json({ error: 'You already have a subscription. Use Manage subscription to change it.' }, { status: 400 });
  }

  try {
    const s = stripe();
    let customer = profile?.stripe_customer_id;
    if (!customer) {
      const created = await s.customers.create({ email: user.email, metadata: { user_id: user.id } });
      customer = created.id;
      await createAdminClient().from('profiles').update({ stripe_customer_id: customer }).eq('id', user.id);
    }
    const session = await s.checkout.sessions.create({
      mode: 'subscription',
      customer,
      client_reference_id: user.id,
      line_items: [{ price, quantity: 1 }],
      subscription_data: { metadata: { user_id: user.id } },
      success_url: `${appUrl()}/billing?status=success`,
      cancel_url: `${appUrl()}/billing?status=cancelled`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return NextResponse.json({ error: 'Could not start checkout. Try again.' }, { status: 502 });
  }
}
