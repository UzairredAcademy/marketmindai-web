import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PLANS } from '@/lib/plans';

export default async function Landing() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect('/dashboard');

  const features = [
    ['AI content generator', 'Describe what you want to say. Get three ready-to-post options in your brand voice.'],
    ['Campaign manager', 'Group posts and emails under a goal and a status so nothing gets lost.'],
    ['Content scheduler', 'Plan posts on a calendar and see your whole month at a glance.'],
    ['Email campaign builder', 'Draft subject lines and copy with AI, preview the email and export clean HTML.'],
    ['Post library', 'Every post in one place, filterable by platform, status and campaign.'],
    ['Performance analytics', 'Track published posts, emails sent, engagement and weekly output.'],
  ];

  return (
    <div className="landing">
      <header className="row landing-top">
        <span className="brand">
          Market<b>Mind</b>AI
        </span>
        <span className="sp" />
        <Link className="btn" href="/login">
          Sign in
        </Link>
        <Link className="btn primary" href="/signup">
          Get started free
        </Link>
      </header>

      <section className="hero">
        <h1>Marketing copy that sounds like your business.</h1>
        <p className="lede">
          MarketMindAI writes social posts and email campaigns in your brand voice, then helps you organise, schedule and
          measure them in one place.
        </p>
        <div className="row">
          <Link className="btn primary" href="/signup">
            Create a free account
          </Link>
        </div>
      </section>

      <section className="grid3">
        {features.map(([t, d]) => (
          <div className="card stack" key={t}>
            <h3>{t}</h3>
            <p className="muted">{d}</p>
          </div>
        ))}
      </section>

      <section className="stack">
        <h2>Plans</h2>
        <div className="grid3">
          {Object.values(PLANS).map((p) => (
            <div className="card stack" key={p.key}>
              <h3>{p.name}</h3>
              <div>
                <span className="price">${p.price}</span>
                <span className="muted"> / month</span>
              </div>
              <ul className="perks">
                {p.perks.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <footer className="small muted landing-foot">
        <span>MarketMindAI</span>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </footer>
    </div>
  );
}
