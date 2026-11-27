'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createPost, saveEmail } from '@/app/actions';
import { TYPES, TONES, TYPE_PLATFORM } from '@/lib/plans';

export default function GenerateClient({ campaigns, defaultTone, remaining, canEmail, hasBrand }) {
  const [f, setF] = useState({ type: 'Instagram caption', tone: defaultTone || 'Friendly', campaign: '', prompt: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [email, setEmail] = useState(null);
  const [left, setLeft] = useState(remaining);
  const [saved, setSaved] = useState({});
  const [note, setNote] = useState('');

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const isEmail = f.type === 'Email copy';

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResults([]);
    setEmail(null);
    setSaved({});
    setNote('');
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: f.type, tone: f.tone, prompt: f.prompt }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Something went wrong.');
      if (d.email) setEmail(d.email);
      else setResults(d.results);
      setLeft(d.remaining);
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function savePost(i) {
    try {
      await createPost({ platform: TYPE_PLATFORM[f.type], text: results[i], campaign_id: f.campaign || null });
      setSaved((s) => ({ ...s, [i]: true }));
    } catch (x) {
      setError(x.message);
    }
  }

  async function sendToBuilder() {
    try {
      await saveEmail({ ...email, campaign_id: f.campaign || null, status: 'draft' });
      setNote('Saved as a draft in the Email builder.');
    } catch (x) {
      setError(x.message);
    }
  }

  function copy(text) {
    navigator.clipboard?.writeText(text).then(() => setNote('Copied.'), () => setNote('Select the text and copy it.'));
  }

  const quota = left === null ? 'Unlimited generations' : `${left} generations left this month`;

  return (
    <div className="grid2">
      <form className="card stack" onSubmit={submit}>
        {!hasBrand && (
          <p className="small muted">
            Tip: <Link href="/brand">set up your brand profile</Link> so posts sound like you.
          </p>
        )}
        <label>
          Content type
          <select value={f.type} onChange={set('type')}>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Tone
          <select value={f.tone} onChange={set('tone')}>
            {TONES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Campaign
          <select value={f.campaign} onChange={set('campaign')}>
            <option value="">No campaign</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          What is it about?
          <textarea
            rows={5}
            required
            maxLength={1500}
            value={f.prompt}
            onChange={set('prompt')}
            placeholder="e.g. Announce free delivery this weekend for first-time customers"
          />
        </label>
        {isEmail && !canEmail && (
          <p className="small muted">
            Email copy is on Pro and Business. <Link href="/billing">See plans</Link>
          </p>
        )}
        <div className="row">
          <button className="btn primary" disabled={busy || left === 0 || (isEmail && !canEmail)}>
            {busy ? 'Writing…' : 'Generate'}
          </button>
          <span className="small muted">{quota}</span>
        </div>
      </form>

      <div className="stack" aria-live="polite">
        {error && <p className="error" role="alert">{error}</p>}
        {note && <p className="notice">{note}</p>}
        {busy && <div className="card muted">Writing your copy{'…'}</div>}

        {email && (
          <div className="card stack">
            <div>
              <div className="subj">{email.subject}</div>
              <div className="small muted">{email.preheader}</div>
            </div>
            <p style={{ whiteSpace: 'pre-wrap' }}>{email.body}</p>
            <div className="row">
              <button className="btn primary" onClick={sendToBuilder}>Save to Email builder</button>
              <button className="btn" onClick={() => copy(`${email.subject}\n\n${email.body}`)}>Copy</button>
            </div>
          </div>
        )}

        {results.map((t, i) => (
          <div className="card post" key={i}>
            <span className="tag">Option {i + 1}</span>
            <textarea
              rows={5}
              value={t}
              onChange={(e) => setResults(results.map((r, j) => (j === i ? e.target.value : r)))}
              aria-label={`Option ${i + 1}`}
            />
            <div className="row">
              <button className="btn primary sm" disabled={saved[i]} onClick={() => savePost(i)}>
                {saved[i] ? 'Saved' : 'Save to library'}
              </button>
              <button className="btn sm" onClick={() => copy(t)}>Copy</button>
            </div>
          </div>
        ))}

        {!busy && !email && !results.length && !error && (
          <div className="empty">Your generated copy appears here. Edit any option before you save it.</div>
        )}
      </div>
    </div>
  );
}
