'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function AuthForm({ mode }) {
  const router = useRouter();
  const signup = mode === 'signup';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const supabase = createClient();
    try {
      if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (data.session) {
          router.push('/dashboard');
          router.refresh();
        } else {
          setNotice('Check your email and click the confirmation link to finish creating your account.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!email) {
      setError('Enter your email first, then click "Forgot password".');
      return;
    }
    setError('');
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    if (error) setError(error.message);
    else setNotice('If that email has an account, a reset link is on its way.');
  }

  return (
    <div className="auth">
      <div className="card stack" style={{ width: '100%', maxWidth: 400 }}>
        <Link href="/" className="brand">
          Market<b>Mind</b>AI
        </Link>
        <h1 style={{ fontSize: '1.5rem' }}>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <form className="stack" onSubmit={submit}>
          <label>
            Email
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="notice" role="status">{notice}</p>}
          <button className="btn primary" disabled={busy}>
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <div className="row small">
          {signup ? (
            <span className="muted">
              Already have an account? <Link href="/login">Sign in</Link>
            </span>
          ) : (
            <>
              <span className="muted">
                New here? <Link href="/signup">Create an account</Link>
              </span>
              <span className="sp" />
              <button type="button" className="linklike" onClick={reset}>Forgot password</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
