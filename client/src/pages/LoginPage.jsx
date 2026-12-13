// Owner login page: email + password form.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { getToken, login } from '../ownerApi.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md">
        <h1 className="text-2xl font-bold text-slate-800">Owner Login</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">ServiceSaathi · Sharma Auto Service, Hapur</p>

        <label className="block text-sm font-medium text-slate-700">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-slate-500 focus:outline-none"
        />

        <label className="block text-sm font-medium text-slate-700">Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-slate-500 focus:outline-none"
        />

        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-800 py-2 font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>

        <Link to="/" className="mt-4 block text-center text-sm text-slate-500 hover:text-slate-800">
          ← Back to customer page
        </Link>
      </form>
    </div>
  );
}
