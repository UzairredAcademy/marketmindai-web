import Link from 'next/link';
import LocalTime from '@/components/LocalTime';
import { getContext } from '@/lib/data';
import { stats } from '@/lib/stats';

export const metadata = { title: 'Home | MarketMindAI' };

function Line({ p, children }) {
  return (
    <div className="stack" style={{ gap: 2 }}>
      <div className="row">
        <span className="tag">{p.platform}</span>
        <span className="small muted">{children}</span>
      </div>
      <p>{p.text.length > 110 ? p.text.slice(0, 110) + '…' : p.text}</p>
    </div>
  );
}

export default async function Dashboard() {
  const { supabase, profile } = await getContext();
  const [posts, emails, campaigns] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }),
    supabase.from('emails').select('*'),
    supabase.from('campaigns').select('id,status'),
  ]);
  const P = posts.data || [];
  const E = emails.data || [];
  const s = stats(P, E, null);
  const active = (campaigns.data || []).filter((c) => c.status === 'active').length;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const upcoming = P.filter((p) => p.status === 'scheduled' && p.scheduled_at && new Date(p.scheduled_at) >= startOfToday)
    .sort((a, b) => (a.scheduled_at < b.scheduled_at ? -1 : 1))
    .slice(0, 4);
  const recent = P.slice(0, 3);

  return (
    <>
      <div className="head">
        <div>
          <h1>{profile.brand_name || 'Welcome to MarketMindAI'}</h1>
          <p className="lede">Write, plan and track your marketing in one place.</p>
        </div>
      </div>

      {!profile.brand_name && (
        <div className="banner">
          <span>Start by setting up your brand profile so the AI writes in your voice.</span>
          <Link href="/brand">Open brand profile</Link>
        </div>
      )}

      <div className="kpis">
        <div className="kpi"><div className="small muted">Active campaigns</div><div className="v">{active}</div></div>
        <div className="kpi"><div className="small muted">Posts published</div><div className="v">{s.published}</div></div>
        <div className="kpi"><div className="small muted">Emails sent</div><div className="v">{s.sent.toLocaleString('en-US')}</div></div>
        <div className="kpi"><div className="small muted">Avg engagement</div><div className="v">{s.engagement == null ? '–' : s.engagement.toFixed(1) + '%'}</div></div>
      </div>

      <div className="grid2">
        <div className="card stack">
          <h2>Coming up</h2>
          {upcoming.length ? (
            upcoming.map((p) => (
              <Line key={p.id} p={p}>
                <LocalTime iso={p.scheduled_at} />
              </Line>
            ))
          ) : (
            <p className="muted">Nothing scheduled. Pick a draft and give it a date.</p>
          )}
          <div><Link className="btn" href="/schedule">Open schedule</Link></div>
        </div>
        <div className="card stack">
          <h2>Start something</h2>
          <div className="row">
            <Link className="btn primary" href="/generate">Generate content</Link>
            <Link className="btn" href="/campaigns">New campaign</Link>
            <Link className="btn" href="/email">Draft an email</Link>
            <Link className="btn" href="/library">Browse library</Link>
          </div>
        </div>
      </div>

      <div className="card stack">
        <h2>Latest in your library</h2>
        {recent.length ? recent.map((p) => <Line key={p.id} p={p}>{p.status}</Line>) : <p className="muted">No posts yet. Generate your first one.</p>}
      </div>
    </>
  );
}
