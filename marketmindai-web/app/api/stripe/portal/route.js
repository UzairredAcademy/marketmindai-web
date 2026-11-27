import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { stripe, appUrl } from '@/lib/stripe';

// Opens Stripe's hosted page where people change plan, update their card or cancel.
export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('stripe_customer_id').eq('id', user.id).single();
  if (!profile?.stripe_customer_id) return NextResponse.json({ error: 'No billing account yet.' }, { status: 400 });

  try {
    const session = await stripe().billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${appUrl()}/billing`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return NextResponse.json({ error: 'Could not open the billing portal. Try again.' }, { status: 502 });
  }
}
