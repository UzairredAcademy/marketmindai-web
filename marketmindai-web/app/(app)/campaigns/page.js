import CampaignsClient from './CampaignsClient';
import { getContext } from '@/lib/data';

export const metadata = { title: 'Campaigns | MarketMindAI' };

export default async function CampaignsPage() {
  const { supabase } = await getContext();
  const [campaigns, posts, emails] = await Promise.all([
    supabase.from('campaigns').select('*').order('created_at', { ascending: false }),
    supabase.from('posts').select('campaign_id'),
    supabase.from('emails').select('campaign_id'),
  ]);
  const count = (rows, id) => (rows || []).filter((r) => r.campaign_id === id).length;
  const items = (campaigns.data || []).map((c) => ({ ...c, posts: count(posts.data, c.id), emails: count(emails.data, c.id) }));

  return (
    <>
      <div className="head">
        <div>
          <h1>Campaigns</h1>
          <p className="lede">Group related content under a goal so you can see how each push is going.</p>
        </div>
      </div>
      <CampaignsClient campaigns={items} />
    </>
  );
}
