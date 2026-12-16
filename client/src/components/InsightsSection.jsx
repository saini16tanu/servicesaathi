// "Insights" on the owner dashboard: 3 number tiles and 4 small charts (Recharts).
// Data comes from GET /api/owner/insights (owner only). No sample numbers, ever:
// if a chart has no data it says "Abhi data nahi hai".
import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList,
} from 'recharts';
import { ownerFetch } from '../ownerApi.js';

const BRAND = '#ea580c'; // brand-600, same orange as the rest of the dashboard
const AXIS = { fill: '#64748b', fontSize: 12 }; // slate-500 text
const GRID = '#e2e8f0'; // slate-200, light so the bars stand out

const RANGES = [
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
];

// "2026-12-16" -> "16 Dec"
function shortDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// 15 -> "3 PM"
function hourLabel(hour) {
  return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
}

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;

// Same look as the top cards.
function Tile({ label, value, note }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800 tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-400">{note}</p>}
    </div>
  );
}

// White card with a title, and the chart (or the "no data" text) inside.
function ChartCard({ title, note, hasData, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {note && <p className="text-xs text-slate-400">{note}</p>}
      <div className="mt-3 h-56">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-slate-400">Abhi data nahi hai</p>
        )}
      </div>
    </div>
  );
}

// Small white box shown when you hover a bar.
function HoverBox({ active, payload, title, unit }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-800">{title(row)}</p>
      <p className="text-slate-600 tabular-nums">
        {row.count} {row.count === 1 ? unit : `${unit}s`}
      </p>
    </div>
  );
}

// Settings shared by every bar.
const barProps = { fill: BRAND, maxBarSize: 28, isAnimationActive: false };
const cursor = { fill: '#f1f5f9' }; // slate-100 behind the hovered bar

export default function InsightsSection({ refreshKey, onLoggedOut }) {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Load again when the range changes, or when the dashboard refreshes.
  useEffect(() => {
    ownerFetch(`/insights?days=${days}`)
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((err) => {
        if (err.message === 'LOGGED_OUT') onLoggedOut();
        else setError(err.message);
      });
  }, [days, refreshKey, onLoggedOut]);

  const hasBookings = data?.totalBookings > 0;
  const hasCalls = data?.totalCalls > 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Insights</h2>
          <p className="text-xs text-slate-500">Bookings made and calls received in this period (cancelled bookings not counted)</p>
        </div>

        {/* Range filter, same style as the bookings filter */}
        <div className="flex rounded-lg bg-slate-100 p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setDays(r.value)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                days === r.value ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {data && (
        <>
          {/* Number tiles */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tile label="Earned (completed)" value={rupees(data.completedEarnings)} note="From completed bookings" />
            <Tile label="Expected (confirmed)" value={rupees(data.expectedEarnings)} note="From confirmed bookings" />
            <Tile label="Urgent Special Condition" value={data.urgentBookings} note="Urgent bookings, not cancelled" />
          </div>

          {/* Charts: 2 per row on a computer, 1 per row on a phone */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title="Bookings per day" hasData={hasBookings}>
              <BarChart data={data.bookingsPerDay} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                <Tooltip cursor={cursor} content={<HoverBox title={(r) => shortDate(r.date)} unit="booking" />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} {...barProps} />
              </BarChart>
            </ChartCard>

            <ChartCard title="Calls by hour of the day" note="Busiest time for calls (India time)" hasData={hasCalls}>
              <BarChart data={data.callsByHour} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="hour" tickFormatter={hourLabel} tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={12} />
                <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={cursor}
                  content={<HoverBox title={(r) => `${hourLabel(r.hour)} – ${hourLabel((r.hour + 1) % 24)}`} unit="call" />}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} {...barProps} />
              </BarChart>
            </ChartCard>

            <ChartCard title="Top 5 services" hasData={hasBookings}>
              <BarChart data={data.topServices} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="service" width={130} tick={AXIS} axisLine={false} tickLine={false} />
                <Tooltip cursor={cursor} content={<HoverBox title={(r) => r.service} unit="booking" />} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} {...barProps}>
                  <LabelList dataKey="count" position="right" fill="#334155" fontSize={12} />
                </Bar>
              </BarChart>
            </ChartCard>

            <ChartCard title="Call results" hasData={hasCalls}>
              <BarChart data={data.callResults} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="result"
                  width={110}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(r) => {
                    const count = data.callResults.find((x) => x.result === r)?.count ?? 0;
                    return `${r[0].toUpperCase() + r.slice(1)} (${count})`; // e.g. "Interested (0)"
                  }}
                />
                <Tooltip cursor={cursor} content={<HoverBox title={(r) => r.result} unit="call" />} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} {...barProps} />
              </BarChart>
            </ChartCard>
          </div>
        </>
      )}
    </section>
  );
}
