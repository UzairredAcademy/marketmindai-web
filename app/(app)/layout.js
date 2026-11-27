import Link from 'next/link';
import NavLinks from '@/components/NavLinks';
import { getContext } from '@/lib/data';
import { PLANS, remainingFor } from '@/lib/plans';

export default async function AppLayout({ children }) {
  const { user, profile } = await getContext();
  const plan = PLANS[profile.plan] || PLANS.free;
  const left = remainingFor(profile);

  return (
    <div className="shell">
      <aside className="rail">
        <Link href="/dashboard" className="brand">
          Market<b>Mind</b>AI
        </Link>
        <NavLinks />
        <div className="rail-foot">
          <span className="badge">
            Plan <b>{plan.name}</b>
          </span>
          <span className="small muted">{left === null ? 'Unlimited generations' : `${left} generations left`}</span>
          <span className="small muted" style={{ wordBreak: 'break-all' }}>{user.email}</span>
          <form action="/auth/signout" method="post">
            <button className="btn sm">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
