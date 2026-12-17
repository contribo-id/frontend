import { useState, type FormEvent } from 'react';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import { Link, navigate } from '../../lib/router';
import type { AuthUser } from './types';

interface Props {
  user: AuthUser | null;
  onRefreshMe: () => Promise<AuthUser | null>;
}

export default function AdminLoginPage({ user, onRefreshMe }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/admin/login', { email, password });
      const currentUser = await onRefreshMe();

      if (currentUser?.role !== 'admin') {
        setError('Sesi admin tidak dapat diverifikasi. Silakan coba masuk kembali.');
        return;
      }

      setPassword('');
      navigate('/dashboard/admin');
    } catch (requestError) {
      setError(extractApiError(requestError, 'Gagal masuk. Silakan coba lagi.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role === 'admin') {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="text-sm text-slate-600">Anda sudah masuk sebagai admin.</p>
        <Link to="/dashboard/admin" className="mt-5 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white">
          Buka Panel Admin
        </Link>
      </div>
    );
  }

  if (user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-rose-700">403 · Tidak berhak</p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">Akun ini bukan admin.</h1>
        <Link to="/dashboard/user" className="mt-5 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white">
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Area Admin</p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">Masuk dengan email dan password</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Khusus admin Contribo. User biasa masuk lewat GitHub.
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </p>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input
              type="email"
              autoComplete="username"
              required
              maxLength={190}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line px-3 py-2.5 font-normal outline-none focus:border-brand-500"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line px-3 py-2.5 font-normal outline-none focus:border-brand-500"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Memeriksa...' : 'Masuk sebagai Admin'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Bukan admin?{' '}
          <Link to="/login" className="font-semibold text-ink hover:text-brand-600">
            Masuk dengan GitHub
          </Link>
        </p>
      </div>
    </div>
  );
}
