import BillingClient from './BillingClient';
import { getContext } from '@/lib/data';
import { PLANS, usedThisMonth } from '@/lib/plans';

export const metadata = { title: 'Billing | MarketMindAI' };

export default async function BillingPage({ searchParams }) {
  const { profile } = await getContext();
  const current = PLANS[profile.plan] ? profile.plan : 'free';
  const used = usedThisMonth(profile);

  return (
    <>
      <div className="head">
        <div>
          <h1>Billing</h1>
          <p className="lede">Your plan sets how many generations you get and which tools are open.</p>
        </div>
      </div>
      <BillingClient
        current={current}
        used={used}
        hasSubscription={Boolean(profile.stripe_subscription_id)}
        hasCustomer={Boolean(profile.stripe_customer_id)}
        status={searchParams?.status || ''}
      />
    </>
  );
}
