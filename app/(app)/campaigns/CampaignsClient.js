'use client';

import { useState } from 'react';
import { createCampaign, setCampaignStatus, deleteCampaign } from '@/app/actions';

const STATUSES = ['draft', 'active', 'paused', 'completed'];

export default function CampaignsClient({ campaigns }) {
  const [form, setForm] = useState({ name: '', goal: '', status: 'draft' });
  const [error, setError] = useState('');
  const [armed, setArmed] = useState('');

  async function run(fn) {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  }

  function create(e) {
    e.preventDefault();
    run(async () => {
      await createCampaign(form);
      setForm({ name: '', goal: '', status: 'draft' });
    });
  }

  function remove(id) {
    if (armed !== id) {
      setArmed(id);
      setTimeout(() => setArmed((a) => (a === id ? '' : a)), 3000);
      return;
    }
    setArmed('');
    run(() => deleteCampaign(id));
  }

  return (
    <>
      <form className="card" onSubmit={create}>
        <div className="row" style={{ alignItems: 'end' }}>
          <label style={{ flex: '2 1 200px' }}>
            Name
            <input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Summer sale" />
          </label>
          <label style={{ flex: '3 1 240px' }}>
            Goal
            <input maxLength={120} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="What should this campaign achieve?" />
          </label>
          <label style={{ flex: '1 1 140px' }}>
            Status
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button className="btn primary">Create campaign</button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="list">
        {campaigns.length === 0 && <div className="empty">No campaigns yet. Create one to group related posts and emails.</div>}
        {campaigns.map((c) => (
          <div className="card stack" key={c.id}>
            <div className="row">
              <h3>{c.name}</h3>
              <span className={`pill s-${c.status}`}>{c.status}</span>
              <div className="sp" />
              <span className="small muted">
                {c.posts} posts, {c.emails} emails
              </span>
            </div>
            <p className="muted">{c.goal || 'No goal set'}</p>
            <div className="row">
              <label style={{ flex: '0 0 160px' }}>
                Status
                <select value={c.status} onChange={(e) => run(() => setCampaignStatus(c.id, e.target.value))}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <div className="sp" />
              <button className={`btn sm danger${armed === c.id ? ' armed' : ''}`} onClick={() => remove(c.id)}>
                {armed === c.id ? 'Click again to confirm' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
