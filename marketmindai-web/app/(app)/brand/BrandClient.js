'use client';

import { useState } from 'react';
import { saveBrand } from '@/app/actions';
import { TONES } from '@/lib/plans';

export default function BrandClient({ initial }) {
  const [b, setB] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const set = (k) => (e) => setB({ ...b, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNote('');
    try {
      await saveBrand(b);
      setNote('Brand profile saved.');
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card stack" style={{ maxWidth: 640 }} onSubmit={submit}>
      <label>
        Brand name
        <input maxLength={60} value={b.brand_name} onChange={set('brand_name')} placeholder="Your business name" />
      </label>
      <label>
        Industry
        <input maxLength={80} value={b.industry} onChange={set('industry')} placeholder="e.g. Specialty bakery" />
      </label>
      <label>
        Target audience
        <textarea rows={2} maxLength={300} value={b.audience} onChange={set('audience')} placeholder="Who are you talking to?" />
      </label>
      <label>
        Voice and style notes
        <textarea rows={3} maxLength={300} value={b.voice} onChange={set('voice')} placeholder="e.g. Warm, short sentences, a little humour, never pushy" />
      </label>
      <label>
        Default tone
        <select value={b.tone} onChange={set('tone')}>
          {TONES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {note && <p className="notice" role="status">{note}</p>}
      <div><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save brand profile'}</button></div>
    </form>
  );
}
