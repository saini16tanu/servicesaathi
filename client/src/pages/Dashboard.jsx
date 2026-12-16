// Owner dashboard: stats cards, bookings table and recent calls.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ownerFetch, logout } from '../ownerApi.js';
import BookingsTable from '../components/BookingsTable.jsx';
import CallsList from '../components/CallsList.jsx';
import Logo from '../components/Logo.jsx';
import MunshiPanel from '../components/MunshiPanel.jsx';
import InsightsSection from '../components/InsightsSection.jsx';

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-800">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-400">{note}</p>}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [calls, setCalls] = useState([]);
  const [filter, setFilter] = useState('today');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0); // change it to load data again
  const [munshiOpen, setMunshiOpen] = useState(false); // is the Munshi panel showing?

  // Load everything when the page opens, when the filter changes, or on refresh.
  useEffect(() => {
    Promise.all([ownerFetch('/stats'), ownerFetch(`/bookings?filter=${filter}`), ownerFetch('/calls')])
      .then(([statsData, bookingsData, callsData]) => {
        setStats(statsData);
        setBookings(bookingsData);
        setCalls(callsData);
        setError('');
      })
      .catch((err) => {
        // Token expired or wrong -> back to login.
        if (err.message === 'LOGGED_OUT') navigate('/login', { replace: true });
        else setError(err.message);
      });
  }, [filter, refreshKey, navigate]);

  // Insights uses this when the login has expired.
  const goToLogin = useCallback(() => navigate('/login', { replace: true }), [navigate]);

  function refresh() {
    setRefreshKey((k) => k + 1);
  }

  async function changeStatus(id, status) {
    try {
      await ownerFetch(`/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      refresh(); // reload table and cards
    } catch (err) {
      if (err.message === 'LOGGED_OUT') navigate('/login', { replace: true });
      else setError(err.message);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <Logo title="ServiceSaathi Dashboard" subtitle="Sharma Auto Service, Hapur" />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              onClick={() => setMunshiOpen(true)}
              disabled={munshiOpen}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Munshi se poochho
            </button>
            <button onClick={refresh} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
              Refresh
            </button>
            <button onClick={handleLogout} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {/* Owner's voice assistant. When it changes a booking, reload the table and cards. */}
        {munshiOpen && (
          <MunshiPanel
            onClose={() => setMunshiOpen(false)}
            onBookingChanged={refresh}
            onLoggedOut={() => navigate('/login', { replace: true })}
          />
        )}

        {/* Top cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Today's bookings" value={stats?.todayBookings ?? '-'} />
          <StatCard label="Upcoming bookings" value={stats?.upcomingBookings ?? '-'} note="From tomorrow" />
          <StatCard label="Total calls" value={stats?.totalCalls ?? '-'} />
          <StatCard
            label="Conversion"
            value={stats ? `${stats.conversion}%` : '-'}
            note={stats ? `${stats.bookedCalls} of ${stats.totalCalls} calls booked` : ''}
          />
        </div>

        {/* Charts, below the top cards and above the bookings table */}
        <InsightsSection refreshKey={refreshKey} onLoggedOut={goToLogin} />

        <BookingsTable bookings={bookings} filter={filter} onFilterChange={setFilter} onStatusChange={changeStatus} />

        <CallsList calls={calls} />
      </main>
    </div>
  );
}
