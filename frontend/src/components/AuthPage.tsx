import { MapPin, Sparkles, Ticket } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from './ErrorBanner';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(demoEmail, demoPass);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl shadow-stone-900/10 md:grid-cols-12">
        <div className="relative flex flex-col justify-between overflow-hidden bg-indigo-950 bg-gradient-to-br from-indigo-950 via-rose-900 to-rose-700 p-8 text-white md:col-span-6 md:p-10">
          <div className="rangoli-grid pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-3.5 py-1 text-xs font-semibold text-amber-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              UtsavPass • India Edition
            </div>

            <h2 className="font-display mt-6 text-3xl font-bold leading-snug sm:text-4xl">
              Your front-row pass to India&apos;s finest live stages.
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-rose-100/90">
              From Sufi nights at NCPA Mumbai and stadium thrillers in Bengaluru
              to theatre classics in New Delhi — reserve confirmed seats in ₹
              with instant booking and effortless cancellation.
            </p>

            <div className="mt-6 flex flex-wrap gap-2 text-xs text-amber-100/90">
              {['Mumbai', 'Bengaluru', 'New Delhi', 'Hyderabad', 'Jaipur'].map(
                (city) => (
                  <span
                    key={city}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 backdrop-blur"
                  >
                    <MapPin className="h-3 w-3 text-amber-300" />
                    {city}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="relative z-10 mt-8 space-y-3 rounded-2xl border border-white/15 bg-black/30 p-4 text-xs backdrop-blur-sm">
            <p className="font-bold uppercase tracking-wider text-amber-200">
              Instant Demo Access
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => quickLogin('user@eventbook.com', 'User@123')}
                className="rounded-xl bg-white px-3.5 py-2 font-semibold text-stone-900 shadow-sm transition hover:bg-amber-50"
              >
                Demo Customer
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => quickLogin('admin@eventbook.com', 'Admin@123')}
                className="rounded-xl border border-amber-300/60 bg-amber-400/20 px-3.5 py-2 font-semibold text-amber-100 transition hover:bg-amber-400/30"
              >
                Demo Admin
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 md:col-span-6 md:p-10">
          <div className="flex items-center gap-2 text-rose-600">
            <Ticket className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-widest">
              {mode === 'login' ? 'Namaste • Welcome back' : 'Join UtsavPass'}
            </span>
          </div>

          <h1 className="font-display mt-2 text-3xl font-bold text-stone-900">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {mode === 'login'
              ? 'Access your tickets, upcoming shows, and instant bookings.'
              : 'Create a free account to book live events across India.'}
          </p>

          <div className="mt-4">
            <ErrorBanner message={error} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-600"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-600"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@example.in"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-600"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition hover:from-rose-500 hover:to-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 border-t border-stone-200 pt-4 text-center text-sm text-stone-500">
            {mode === 'login' ? (
              <>
                New to UtsavPass?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="font-bold text-rose-600 hover:text-rose-700"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="font-bold text-rose-600 hover:text-rose-700"
                >
                  Sign in instead
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
