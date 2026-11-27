import Link from 'next/link';
import EmailClient from './EmailClient';
import { getContext } from '@/lib/data';
import { PLANS, remainingFor } from '@/lib/plans';

export const metadata = { title: 'Email builder | MarketMindAI' };

export default async function EmailPage() {
  const { supabase, profile } = await getContext();
  const plan = PLANS[profile.plan] || PLANS.free;

  if (!plan.email) {
    return (
      <>
        <div className="head"><h1>Email builder</h1></div>
        <div className="card stack">
          <h2>Email campaigns are on Pro and Business</h2>
          <p className="muted">
            Build emails with AI copy, subject lines and a live preview, then save or export them. Your current plan is {plan.name}.
          </p>
          <div><Link className="btn primary" href="/billing">See plans</Link></div>
        </div>
      </>
    );
  }

  const [emails, campaigns] = await Promise.all([
    supabase.from('emails').select('*').order('created_at', { ascending: false }),
    supabase.from('campaigns').select('id,name').order('created_at', { ascending: false }),
  ]);

  return (
    <>
      <div className="head">
        <div>
          <h1>Email builder</h1>
          <p className="lede">Draft with AI, tune the subject line, check the preview, then save or export.</p>
        </div>
      </div>
      <EmailClient
        emails={emails.data || []}
        campaigns={campaigns.data || []}
        brandName={profile.brand_name}
        remaining={remainingFor(profile)}
      />
    </>
  );
}
