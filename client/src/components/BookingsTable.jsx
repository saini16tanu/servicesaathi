// Bookings table with Today / Upcoming / All filter and a status dropdown.
import { useState } from 'react';
import { formatDate, formatTime } from '../format.js';

const FILTERS = [
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'all', label: 'All' },
];

// Colour of the status dropdown.
const STATUS_COLORS = {
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  completed: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function BookingsTable({ bookings, filter, onFilterChange, onStatusChange }) {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <section className="rounded-xl bg-white shadow-sm border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
        <h2 className="text-lg font-semibold text-slate-800">Bookings</h2>

        {/* Filter buttons */}
        <div className="flex rounded-lg bg-slate-100 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => onFilterChange(f.value)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                filter === f.value ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {bookings.length === 0 ? (
        <p className="p-6 text-center text-sm text-slate-500">No bookings here yet.</p>
      ) : (
        // overflow-x-auto lets the table scroll sideways on small screens
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Booking ID</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {b.bookingId || '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.date)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatTime(b.time)}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{b.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{b.phone}</td>
                  <td className="px-4 py-3">
                    {b.vehicleModel} <span className="text-slate-400">({b.vehicleType})</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{b.service}</span>
                      {b.urgent && (
                        <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-inset ring-red-200">
                          Urgent
                        </span>
                      )}
                    </div>
                    {b.conditionNote && (
                      <button
                        type="button"
                        onClick={() => setExpandedId((id) => (id === b._id ? null : b._id))}
                        title={b.conditionNote}
                        className="mt-1 block max-w-[220px] text-left text-xs text-slate-500 hover:text-slate-700"
                      >
                        <span className={expandedId === b._id ? 'whitespace-normal break-words' : 'block truncate'}>
                          {b.conditionNote}
                        </span>
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{b.price != null ? `₹${b.price}` : '-'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={b.status}
                      onChange={(e) => onStatusChange(b._id, e.target.value)}
                      className={`rounded-md border px-2 py-1 text-xs font-medium ${STATUS_COLORS[b.status] || ''}`}
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
