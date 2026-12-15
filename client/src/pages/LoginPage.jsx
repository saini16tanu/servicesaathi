// Owner login page: split layout on desktop, single column on mobile.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { getToken, login } from '../ownerApi.js';
import Logo from '../components/Logo.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Already logged in? Go straight to the dashboard.
  if (getToken()) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e) {
    e.preventDefault(); // stop the page from reloading
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 sm:p-6">
      <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/70 md:grid md:grid-cols-2">
        {/* Left brand panel */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 bg-brand-50/60 p-6 sm:p-10 md:border-b-0 md:border-r">
          <Logo title="ServiceSaathi" subtitle="Sharma Auto Service, Hapur" />

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Owner Portal</p>
            <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">Sharma Auto Service</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Daily bookings, service slots, aur customer call logs ek jagah manage karein.
            </p>
          </div>

          <p className="hidden text-xs text-slate-500 md:block">
            Authorized workshop staff ke liye
          </p>
        </div>

        {/* Right login form */}
        <div className="p-6 sm:p-10">
          <h1 className="text-2xl font-bold text-slate-900">Owner Login</h1>
          <p className="mt-1 text-sm text-slate-500">Dashboard kholne ke liye sign in karein</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="owner-email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="owner-email"
                type="email"
                autoComplete="email"
                required
                placeholder="owner@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="owner-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="owner-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Logging in...</span>
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft size={15} />
            <span>Back to customer page</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
