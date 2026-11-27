'use client';

import { useEffect, useState } from 'react';
import { schedulePost, updatePost } from '@/app/actions';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmt = (iso) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function ScheduleClient({ posts }) {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState({ y: 0, m: 0 });
  const [sel, setSel] = useState('');
  const [pick, setPick] = useState('');
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');

  // Dates depend on the visitor's time zone, so build them in the browser after the first render.
  useEffect(() => {
    const n = new Date();
    setView({ y: n.getFullYear(), m: n.getMonth() });
    setSel(ymd(n));
    setWhen(`${ymd(n)}T09:00`);
    setMounted(true);
  }, []);

  if (!mounted) return <div className="card muted">Loading calendar{'…'}</div>;

  const drafts = posts.filter((p) => p.status === 'draft');
  const planned = posts.filter((p) => p.status !== 'draft' && p.scheduled_at);
  const dayItems = (d) => planned.filter((p) => ymd(new Date(p.scheduled_at)) === d);

  const first = new Date(view.y, view.m, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const total = Math.ceil((offset + days) / 7) * 7;
  const todayS = ymd(new Date());
  const cells = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(view.y, view.m, 1 - offset + i);
    cells.push({ d, s: ymd(d), items: dayItems(ymd(d)) });
  }

  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const upcoming = planned
    .filter((p) => p.status === 'scheduled' && new Date(p.scheduled_at) >= startToday)
    .sort((a, b) => (a.scheduled_at < b.scheduled_at ? -1 : 1))
    .slice(0, 8);

  async function run(fn) {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  }

  function schedule(e) {
    e.preventDefault();
    const id = pick || drafts[0]?.id;
    if (!id || !when) return;
    run(async () => {
      await schedulePost(id, new Date(when).toISOString());
      setSel(when.slice(0, 10));
      const d = new Date(when);
      setView({ y: d.getFullYear(), m: d.getMonth() });
      setPick('');
    });
  }

  function move(delta) {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  }

  const Item = ({ p }) => (
    <div className="stack" style={{ gap: 6 }}>
      <div className="row">
        <span className="tag">{p.platform}</span>
        <span className="small muted">{fmt(p.scheduled_at)}</span>
        <span className={`pill s-${p.status}`}>{p.status}</span>
        <div className="sp" />
        {p.status === 'scheduled' && (
          <>
            <button className="btn sm" onClick={() => run(() => updatePost(p.id, { status: 'published' }))}>Mark published</button>
            <button className="btn sm" onClick={() => run(() => updatePost(p.id, { status: 'draft' }))}>Unschedule</button>
          </>
        )}
      </div>
      <p style={{ whiteSpace: 'pre-wrap' }}>{p.text.length > 160 ? p.text.slice(0, 160) + '…' : p.text}</p>
    </div>
  );

  const monthLabel = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const selItems = dayItems(sel);
  const selLabel = new Date(sel + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="grid2">
        <div className="card stack">
          <div className="row">
            <h2>{monthLabel}</h2>
            <div className="sp" />
            <button className="btn sm" onClick={() => move(-1)} aria-label="Previous month">Prev</button>
            <button
              className="btn sm"
              onClick={() => {
                const n = new Date();
                setView({ y: n.getFullYear(), m: n.getMonth() });
                setSel(ymd(n));
              }}
            >
              Today
            </button>
            <button className="btn sm" onClick={() => move(1)} aria-label="Next month">Next</button>
          </div>
          <div className="cal">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => (
              <div className="dow" key={n}>{n}</div>
            ))}
            {cells.map((c) => (
              <button
                key={c.s}
                className={`day${c.d.getMonth() !== view.m ? ' out' : ''}${c.s === todayS ? ' today' : ''}${c.s === sel ? ' sel' : ''}`}
                onClick={() => {
                  setSel(c.s);
                  setWhen(`${c.s}T09:00`);
                }}
              >
                <span className="n">{c.d.getDate()}</span>
                {c.items.slice(0, 2).map((p) => (
                  <span className="chip" key={p.id}>{p.platform}</span>
                ))}
                {c.items.length > 2 && <span className="chip">+{c.items.length - 2}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="stack">
          <form className="card stack" onSubmit={schedule}>
            <h2>Schedule a post</h2>
            {drafts.length ? (
              <>
                <label>
                  Draft
                  <select value={pick || drafts[0].id} onChange={(e) => setPick(e.target.value)}>
                    {drafts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.platform}: {p.text.slice(0, 48)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Date and time
                  <input type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} />
                </label>
                <button className="btn primary">Schedule</button>
              </>
            ) : (
              <p className="muted">No drafts to schedule. Generate or write a post first.</p>
            )}
          </form>
          <div className="card stack">
            <h3>On {selLabel}</h3>
            {selItems.length ? selItems.map((p, i) => (
              <div className="stack" key={p.id}>
                {i > 0 && <hr className="sep" />}
                <Item p={p} />
              </div>
            )) : <p className="muted">Nothing planned for this day.</p>}
          </div>
        </div>
      </div>

      <div className="card stack">
        <h2>Coming up</h2>
        {upcoming.length ? upcoming.map((p, i) => (
          <div className="stack" key={p.id}>
            {i > 0 && <hr className="sep" />}
            <Item p={p} />
          </div>
        )) : <p className="muted">No upcoming scheduled posts.</p>}
      </div>
    </>
  );
}
