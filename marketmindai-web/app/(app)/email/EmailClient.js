'use client';

import { useState } from 'react';
import { saveEmail, updateEmail, deleteEmail } from '@/app/actions';
import { emailFile, bodyParagraphs } from '@/lib/emailHtml';

const BLANK = { id: null, campaign_id: '', subject: '', preheader: '', body: '' };

export default function EmailClient({ emails, campaigns, brandName, remaining }) {
  const [e, setE] = useState(BLANK);
  const [brief, setBrief] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [left, setLeft] = useState(remaining);
  const [armed, setArmed] = useState('');

  const set = (k) => (ev) => setE({ ...e, [k]: ev.target.value });
  const name = brandName || 'Your brand';
  const campName = (id) => campaigns.find((c) => c.id === id)?.name || 'No campaign';

  async function run(fn, ok) {
    setError('');
    setNote('');
    try {
      await fn();
      if (ok) setNote(ok);
    } catch (x) {
      setError(x.message);
    }
  }

  async function draftWithAi() {
    if (!brief.trim()) {
      setError('Add a short brief for the AI first.');
      return;
    }
    setBusy(true);
    setError('');
    setNote('');
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'Email copy', tone: 'Friendly', prompt: brief }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Something went wrong.');
      setE((cur) => ({ ...cur, subject: d.email.subject, preheader: d.email.preheader, body: d.email.body }));
      setLeft(d.remaining);
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }

  function save(status) {
    run(async () => {
      const r = await saveEmail({ ...e, status });
      setE((cur) => ({ ...cur, id: r.id }));
    }, status === 'ready' ? 'Saved as ready to send.' : 'Draft saved.');
  }

  function copyHtml() {
    if (!e.subject.trim() && !e.body.trim()) return setError('Write something first.');
    navigator.clipboard?.writeText(emailFile(e, brandName)).then(() => setNote('HTML copied.'), () => setError('Could not copy.'));
  }

  function download() {
    if (!e.subject.trim() && !e.body.trim()) return setError('Write something first.');
    const blob = new Blob([emailFile(e, brandName)], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (e.subject || 'email').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.html';
    a.click();
    URL.revokeObjectURL(url);
  }

  function remove(id) {
    if (armed !== id) {
      setArmed(id);
      setTimeout(() => setArmed((a) => (a === id ? '' : a)), 3000);
      return;
    }
    setArmed('');
    run(async () => {
      await deleteEmail(id);
      if (e.id === id) setE(BLANK);
    });
  }

  const paras = bodyParagraphs(e.body);

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {note && <p className="notice" role="status">{note}</p>}
      <div className="grid2">
        <div className="card stack">
          <div className="row">
            <h2>{e.id ? 'Editing email' : 'New email'}</h2>
            <div className="sp" />
            {e.id && <button className="btn sm" onClick={() => setE(BLANK)}>Start a new email</button>}
          </div>
          <label>
            Campaign
            <select value={e.campaign_id || ''} onChange={set('campaign_id')}>
              <option value="">No campaign</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            Brief for AI
            <textarea rows={2} maxLength={1500} value={brief} onChange={(ev) => setBrief(ev.target.value)} placeholder="e.g. Announce our weekend sale to past customers" />
          </label>
          <div className="row">
            <button className="btn" disabled={busy || left === 0} onClick={draftWithAi}>{busy ? 'Writing…' : 'Draft with AI'}</button>
            <span className="small muted">{left === null ? 'Unlimited generations' : `${left} generations left this month`}</span>
          </div>
          <label>
            Subject line
            <input maxLength={120} value={e.subject} onChange={set('subject')} placeholder="Subject line" />
          </label>
          <label>
            Preheader
            <input maxLength={140} value={e.preheader} onChange={set('preheader')} placeholder="Short preview text" />
          </label>
          <label>
            Body
            <textarea rows={10} maxLength={20000} value={e.body} onChange={set('body')} placeholder="Separate paragraphs with a blank line" />
          </label>
          <div className="row">
            <button className="btn primary" onClick={() => save('draft')}>Save draft</button>
            <button className="btn" onClick={() => save('ready')}>Save as ready</button>
          </div>
        </div>

        <div className="card stack">
          <div className="row">
            <h2>Preview</h2>
            <div className="sp" />
            <button className="btn sm" onClick={copyHtml}>Copy HTML</button>
            <button className="btn sm" onClick={download}>Download .html</button>
          </div>
          <div className="mail">
            <div className="mh">{name}</div>
            <div className="mb">
              <div className="subj" style={{ marginBottom: 2 }}>{e.subject || 'Subject line'}</div>
              <div className="pre" style={{ marginBottom: 16 }}>{e.preheader}</div>
              {paras.length ? paras.map((p, i) => (
                <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>
              )) : <p style={{ color: '#9ca3af' }}>Your email body appears here.</p>}
            </div>
            <div className="mf">You received this email from {name}.</div>
          </div>
        </div>
      </div>

      <h2>Saved emails</h2>
      <div className="list">
        {emails.length === 0 && <div className="empty">Saved emails appear here.</div>}
        {emails.map((m) => (
          <div className="card stack" key={m.id}>
            <div className="row">
              <h3>{m.subject || '(no subject)'}</h3>
              <span className={`pill s-${m.status}`}>{m.status}</span>
              <div className="sp" />
              <span className="small muted">{campName(m.campaign_id)}</span>
            </div>
            <div className="row">
              <label style={{ flex: '0 0 150px' }}>
                Status
                <select value={m.status} onChange={(ev) => run(() => updateEmail(m.id, { status: ev.target.value }))}>
                  {['draft', 'ready', 'sent'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              {m.status === 'sent' && (
                <label style={{ flex: '0 0 150px' }}>
                  Recipients
                  <input type="number" min="0" defaultValue={m.sent_count} onBlur={(ev) => run(() => updateEmail(m.id, { sent_count: ev.target.value }))} />
                </label>
              )}
              <div className="sp" />
              <button
                className="btn sm"
                onClick={() => {
                  setE({ id: m.id, campaign_id: m.campaign_id || '', subject: m.subject, preheader: m.preheader, body: m.body });
                  window.scrollTo(0, 0);
                }}
              >
                Open
              </button>
              <button className={`btn sm danger${armed === m.id ? ' armed' : ''}`} onClick={() => remove(m.id)}>
                {armed === m.id ? 'Click again to confirm' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
