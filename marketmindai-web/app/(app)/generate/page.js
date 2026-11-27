import GenerateClient from './GenerateClient';
import { getContext } from '@/lib/data';
import { PLANS, remainingFor } from '@/lib/plans';

export const metadata = { title: 'Generate | MarketMindAI' };

export default async function GeneratePage() {
  const { supabase, profile } = await getContext();
  const { data: campaigns } = await supabase.from('campaigns').select('id,name').order('created_at', { ascending: false });
  const plan = PLANS[profile.plan] || PLANS.free;

  return (
    <>
      <div className="head">
        <div>
          <h1>Generate content</h1>
          <p className="lede">Describe what you want to say. MarketMindAI writes three options in your brand voice.</p>
        </div>
      </div>
      <GenerateClient
        campaigns={campaigns || []}
        defaultTone={profile.tone}
        remaining={remainingFor(profile)}
        canEmail={plan.email}
        hasBrand={Boolean(profile.brand_name)}
      />
    </>
  );
}
