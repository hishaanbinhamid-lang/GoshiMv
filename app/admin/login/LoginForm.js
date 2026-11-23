'use client';

import { useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

export default function LoginForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const { error: err } = await browserClient().auth.signInWithPassword({
      email: String(fd.get('email')),
      password: String(fd.get('password')),
    });
    if (err) {
      setError(err.message === 'Invalid login credentials' ? 'Wrong email or password.' : err.message);
      setBusy(false);
      return;
    }
    window.location.href = '/admin';
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div>
        <label className="label">Email</label>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label">Password</label>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn-dark w-full py-3">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
