'use client';

import { useState } from 'react';
import { createPost, updatePost, deletePost } from '@/app/actions';
import { PLATFORMS } from '@/lib/plans';

const fmt = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function LibraryClient({ posts, campaigns }) {
  const [flt, setFlt] = useState({ platform: '', status: '', campaign: '', q: '' });
  const [nw, setNw] = useState({ platform: 'Instagram', text: '' });
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [armed, setArmed] = useState('');

  const items = posts.filter(
    (p) =>
      (!flt.platform || p.platform === flt.platform) &&
      (!flt.status || p.status === flt.status) &&
      (!flt.campaign || (flt.campaign === 'none' ? !p.campaign_id : p.campaign_id === flt.campaign)) &&
      (!flt.q || p.text.toLowerCase().includes(flt.q.toLowerCase()))
  );

  async function run(fn, ok) {
    setError('');
    setNote('');
    try {
      await fn();
      if (ok) setNote(ok);
    } catch (e) {
      setError(e.message);
    }
  }

  function remove(id) {
    if (armed !== id) {
      setArmed(id);
      setTimeout(() => setArmed((a) => (a === id ? '' : a)), 3000);
      return;
    }
    setArmed('');
    run(() => deletePost(id));
  }

  const setF = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });

  return (
    <>
      <div className="card">
        <div className="row" style={{ alignItems: 'end' }}>
          <label style={{ flex: '1 1 130px' }}>
            Platform
            <select value={flt.platform} onChange={setF('platform')}>
              <option value="">All</option>
              {PLATFORMS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label style={{ flex: '1 1 130px' }}>
            Status
            <select value={flt.status} onChange={setF('status')}>
              <option value="">All</option>
              {['draft', 'scheduled', 'published'].map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label style={{ flex: '1 1 150px' }}>
            Campaign
            <select value={flt.campaign} onChange={setF('campaign')}>
              <option value="">All</option>
              <option value="none">No campaign</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label style={{ flex: '2 1 180px' }}>
            Search
            <input type="search" value={flt.q} onChange={setF('q')} placeholder="Search text" />
          </label>
        </div>
      </div>

      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await createPost(nw);
            setNw({ ...nw, text: '' });
          }, 'Added as a draft.');
        }}
      >
        <h3>Write a post by hand</h3>
        <div className="row" style={{ alignItems: 'end' }}>
          <label style={{ flex: '0 0 150px' }}>
            Platform
            <select value={nw.platform} onChange={(e) => setNw({ ...nw, platform: e.target.value })}>
              {PLATFORMS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label style={{ flex: '1 1 260px' }}>
            Text
            <input required maxLength={2000} value={nw.text} onChange={(e) => setNw({ ...nw, text: e.target.value })} placeholder="Type your post" />
          </label>
          <button className="btn primary">Add to library</button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {note && <p className="notice" role="status">{note}</p>}

      <div className="list">
        {items.length === 0 && <div className="empty">{posts.length ? 'No posts match these filters.' : 'Your library is empty. Generate or write your first post.'}</div>}
        {items.map((p) => {
          const statuses = p.status === 'scheduled' ? ['draft', 'scheduled', 'published'] : ['draft', 'published'];
          return (
            <div className="card post" key={p.id}>
              <div className="row">
                <span className="tag">{p.platform}</span>
                <span className={`pill s-${p.status}`}>{p.status}</span>
                {p.status === 'scheduled' && p.scheduled_at && <span className="small muted">{fmt(p.scheduled_at)}</span>}
              </div>
              <textarea
                rows={4}
                defaultValue={p.text}
                aria-label="Post text"
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== p.text) run(() => updatePost(p.id, { text: v }));
                }}
              />
              <div className="row">
                <label>
                  Status
                  <select value={p.status} onChange={(e) => run(() => updatePost(p.id, { status: e.target.value }))}>
                    {statuses.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <label>
                  Campaign
                  <select value={p.campaign_id || ''} onChange={(e) => run(() => updatePost(p.id, { campaign_id: e.target.value || null }))}>
                    <option value="">No campaign</option>
                    {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                {p.status === 'published' && (
                  <label>
                    Engagement rate %
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      defaultValue={p.engagement ?? ''}
                      placeholder="e.g. 4.2"
                      onBlur={(e) => {
                        const cur = p.engagement == null ? '' : String(Number(p.engagement));
                        if (e.target.value !== cur) run(() => updatePost(p.id, { engagement: e.target.value }));
                      }}
                    />
                  </label>
                )}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => navigator.clipboard?.writeText(p.text).then(() => setNote('Copied.'), () => setError('Could not copy.'))}>Copy</button>
                <div className="sp" />
                <button className={`btn sm danger${armed === p.id ? ' armed' : ''}`} onClick={() => remove(p.id)}>
                  {armed === p.id ? 'Click again to confirm' : 'Delete'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
