'use client';

import { useState } from 'react';
import { PLANS } from '@/lib/plans';

export default function BillingClient({ current, used, hasSubscription, hasCustomer, status }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const limit = PLANS[current].limit;
  const pct = limit < 0 ? 100 : Math.min(100, (used / limit) * 100);

  async function go(url, body, key) {
    setBusy(key);
    setError('');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Something went wrong.');
      window.location.href = d.url;
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  }

  return (
    <>
      {status === 'success' && (
        <div className="banner">
          <span>Thanks! Your payment went through. Your plan updates within a few seconds. Refresh if it still shows the old plan.</span>
        </div>
      )}
      {status === 'cancelled' && <div className="banner"><span>Checkout was cancelled. You have not been charged.</span></div>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="card stack">
        <div className="row">
          <h2>This month</h2>
          <div className="sp" />
          <span className="muted">{used} used{limit < 0 ? '' : ` of ${limit}`}</span>
        </div>
        <div className="meter"><i style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="grid3">
        {Object.values(PLANS).map((p) => (
          <div className={`card plan stack${p.key === current ? ' cur' : ''}`} key={p.key}>
            <h2>{p.name}</h2>
            <div>
              <span className="price">${p.price}</span>
              <span className="muted"> / month</span>
            </div>
            <ul className="perks">
              {p.perks.map((x) => <li key={x}>{x}</li>)}
            </ul>
            {p.key === current ? (
              <button className="btn" disabled>Current plan</button>
            ) : p.key === 'free' ? (
              hasSubscription ? <p className="small muted">Cancel your subscription to return to Free.</p> : null
            ) : hasSubscription ? (
              <button className="btn" disabled={busy === 'portal'} onClick={() => go('/api/stripe/portal', null, 'portal')}>
                Change in billing portal
              </button>
            ) : (
              <button className="btn primary" disabled={Boolean(busy)} onClick={() => go('/api/stripe/checkout', { plan: p.key }, p.key)}>
                {busy === p.key ? 'Opening checkout…' : `Upgrade to ${p.name}`}
              </button>
            )}
          </div>
        ))}
      </div>

      {hasCustomer && (
        <div className="card stack">
          <h2>Manage subscription</h2>
          <p className="muted">Update your card, download invoices, change plan or cancel.</p>
          <div>
            <button className="btn" disabled={busy === 'portal'} onClick={() => go('/api/stripe/portal', null, 'portal')}>
              {busy === 'portal' ? 'Opening…' : 'Open billing portal'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
