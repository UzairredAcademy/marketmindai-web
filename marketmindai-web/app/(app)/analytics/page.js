import Link from 'next/link';
import { getContext } from '@/lib/data';
import { stats, weekBuckets } from '@/lib/stats';

export const metadata = { title: 'Analytics | MarketMindAI' };

function Chart({ buckets }) {
  const W = 640, H = 230, l = 34, r = 8, t = 10, bt = 28;
  const pw = W - l - r, ph = H - t - bt;
  let mx = Math.max(4, ...buckets.map((b) => b.posts + b.emails));
  mx = Math.ceil(mx / 2) * 2;
  const bw = pw / buckets.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Content created per week over the last eight weeks">
      {[0, 1, 2, 3, 4].map((i) => {
        const y = t + ph - (ph * i) / 4;
        return (
          <g key={i}>
            <line className="g" x1={l} x2={W - r} y1={y} y2={y} />
            <text x={l - 6} y={y + 4} textAnchor="end">{(mx / 4) * i}</text>
          </g>
        );
      })}
      {buckets.map((b, i) => {
        const x = l + i * bw + bw * 0.2, w = bw * 0.6;
        const hp = (ph * b.posts) / mx, hm = (ph * b.emails) / mx, y0 = t + ph;
        return (
          <g key={i}>
            {b.posts > 0 && <rect className="b1" x={x} y={y0 - hp} width={w} height={hp} rx="2" />}
            {b.emails > 0 && <rect className="b2" x={x} y={y0 - hp - hm} width={w} height={hm} rx="2" />}
            <text x={x + w / 2} y={H - 8} textAnchor="middle">
              {b.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default async function AnalyticsPage({ searchParams }) {
  const { supabase } = await getContext();
  const [posts, emails, campaigns] = await Promise.all([
    supabase.from('posts').select('campaign_id,status,engagement,created_at'),
    supabase.from('emails').select('campaign_id,status,sent_count,created_at'),
    supabase.from('campaigns').select('id,name,status').order('created_at', { ascending: false }),
  ]);
  const P = posts.data || [], E = emails.data || [], C = campaigns.data || [];
  const sel = C.some((c) => c.id === searchParams?.campaign) ? searchParams.campaign : '';
  const s = stats(P, E, sel);
  const buckets = weekBuckets(P, E, sel);

  return (
    <>
      <div className="head">
        <div>
          <h1>Analytics</h1>
          <p className="lede">Output and results for each campaign. Engagement rates come from the figures you enter on published posts in the library.</p>
        </div>
        <form method="get">
          <label style={{ minWidth: 200 }}>
            Campaign
            <select name="campaign" defaultValue={sel}>
              <option value="">All campaigns</option>
              {C.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button className="btn sm" style={{ marginTop: 6 }}>Apply</button>
        </form>
      </div>

      <div className="kpis">
        <div className="kpi"><div className="small muted">Posts published</div><div className="v">{s.published}</div></div>
        <div className="kpi"><div className="small muted">Emails sent</div><div className="v">{s.sent.toLocaleString('en-US')}</div></div>
        <div className="kpi"><div className="small muted">Avg engagement rate</div><div className="v">{s.engagement == null ? '–' : s.engagement.toFixed(1) + '%'}</div></div>
        <div className="kpi"><div className="small muted">Content pieces</div><div className="v">{s.posts + s.emails}</div></div>
      </div>

      <div className="card stack">
        <h2>Content created per week</h2>
        <div className="legend">
          <span><i style={{ background: 'var(--accent)' }} />Posts</span>
          <span><i style={{ background: 'var(--accent2)' }} />Emails</span>
        </div>
        <Chart buckets={buckets} />
      </div>

      <div className="card stack">
        <h2>By campaign</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Campaign</th><th>Status</th><th>Published</th><th>Emails sent</th><th>Engagement</th><th>Pieces</th></tr>
            </thead>
            <tbody>
              {C.length === 0 && <tr><td colSpan="6" className="muted">No campaigns yet. <Link href="/campaigns">Create one</Link>.</td></tr>}
              {C.map((c) => {
                const x = stats(P, E, c.id);
                return (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td><span className={`pill s-${c.status}`}>{c.status}</span></td>
                    <td>{x.published}</td>
                    <td>{x.sent.toLocaleString('en-US')}</td>
                    <td>{x.engagement == null ? '–' : x.engagement.toFixed(1) + '%'}</td>
                    <td>{x.posts + x.emails}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
