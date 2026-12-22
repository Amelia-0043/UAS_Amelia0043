'use client';

import { useActionState, useState } from 'react';
import { loginAction } from '@/app/admin/actions';

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, { error: '' });
  const [email, setEmail] = useState('');

  return (
    <>
      {state?.error && (
        <div className="alert alert-danger" role="alert">{state.error}</div>
      )}

      <form action={formAction}>
        <div className="mb-3">
          <label htmlFor="email" className="form-label">Email</label>
          <input
            type="email"
            className="form-control"
            id="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={150}
            autoComplete="email"
            placeholder="nama@email.com"
            required
            autoFocus
          />
        </div>

        <div className="mb-4">
          <label htmlFor="password" className="form-label">Password</label>
          <input
            type="password"
            className="form-control"
            id="password"
            name="password"
            maxLength={200}
            autoComplete="current-password"
            required
          />
        </div>

        <button type="submit" className="btn btn-hm w-100" disabled={pending}>
          {pending ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </>
  );
}
