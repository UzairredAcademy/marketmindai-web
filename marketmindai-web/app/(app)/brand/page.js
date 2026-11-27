import BrandClient from './BrandClient';
import { getContext } from '@/lib/data';

export const metadata = { title: 'Brand | MarketMindAI' };

export default async function BrandPage() {
  const { profile } = await getContext();
  return (
    <>
      <div className="head">
        <div>
          <h1>Brand profile</h1>
          <p className="lede">Every generation reads this, so posts and emails stay on brand.</p>
        </div>
      </div>
      <BrandClient
        initial={{
          brand_name: profile.brand_name || '',
          industry: profile.industry || '',
          audience: profile.audience || '',
          voice: profile.voice || '',
          tone: profile.tone || 'Friendly',
        }}
      />
    </>
  );
}
