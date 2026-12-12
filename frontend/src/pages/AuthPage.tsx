import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import ErrorNote from '../components/ErrorNote';
import { useAuth } from '../context/AuthContext';

/** One component serves both /login and /register. */
export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLogin = mode === 'login';
  const redirectTo = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/';

  if (user) return <Navigate to={redirectTo} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-[80vh] max-w-5xl items-center gap-10 px-4 py-10 md:grid-cols-2">
      <section aria-hidden className="hidden md:block">
        <div className="ticket rotate-[-2deg] !flex-col">
          <div className="p-8">
            <p className="text-sm font-semibold text-ink-soft">ADMIT ANY NUMBER · YOUR NEXT NIGHT OUT</p>
            <h1 className="mt-3 text-5xl font-extrabold leading-[1.05]">Find it. Book it. Keep the stub.</h1>
          </div>
          <div className="ticket-stub !border-l-0 !p-6"><p className="text-ink-soft">Concerts, conferences, matches and plays, all in one place.</p></div>
        </div>
      </section>

      <section>
        <h1 className="text-4xl font-extrabold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="mt-2 text-ink-soft">{isLogin ? 'Log in to see what is on.' : 'It takes under a minute.'}</p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {!isLogin && (
            <div><label className="label" htmlFor="name">Full name</label><input id="name" className="field" autoComplete="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          )}
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" className="field" autoComplete={isLogin ? 'current-password' : 'new-password'} required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {!isLogin && <p className="mt-1 text-xs text-ink-faint">At least 8 characters.</p>}
          </div>
          <ErrorNote message={error} />
          <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        </form>
        <p className="mt-6 text-sm text-ink-soft">
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <Link className="font-bold text-brand underline" to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Log in'}</Link>
        </p>
      </section>
    </main>
  );
}
