// Ticket-style confirmation receipt shown when a booking is created.
import { Check } from 'lucide-react';
import { formatDate, formatTime } from '../format.js';

export default function BookingCard({ booking }) {
  const details = [
    { label: 'Customer', value: booking.name },
    { label: 'Phone', value: booking.phone, tabular: true },
    { label: 'Vehicle', value: `${booking.vehicleModel} (${booking.vehicleType})` },
    { label: 'Service', value: booking.service },
    { label: 'Date', value: formatDate(booking.date) },
    { label: 'Time', value: formatTime(booking.time), tabular: true },
  ];

  return (
    <div className="w-full rounded-xl border border-slate-200 border-t-4 border-t-brand-600 bg-white text-left shadow-sm overflow-hidden">
      {/* Top header: shop name + confirmation label */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">Sharma Auto Service</p>
          <p className="text-[11px] text-slate-500">Hapur</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {booking.urgent && (
            <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 ring-1 ring-inset ring-red-200">
              Urgent
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700 ring-1 ring-inset ring-green-200">
            <Check size={12} strokeWidth={2.5} />
            Booking confirmed
          </span>
        </div>
      </div>

      {/* Prominent Booking ID */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Booking ID</span>
        <span className="font-mono text-base font-bold tracking-wide text-slate-900 tabular-nums">
          {booking.bookingId || '—'}
        </span>
      </div>

      {/* Two-column details */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3.5">
        {details.map((item) => (
          <div key={item.label} className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{item.label}</p>
            <p className={`mt-0.5 break-words text-sm font-medium text-slate-800 ${item.tabular ? 'tabular-nums' : ''}`}>
              {item.value}
            </p>
          </div>
        ))}

        {booking.conditionNote && (
          <div className="col-span-2 min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Special Condition</p>
            <p className="mt-0.5 break-words text-sm font-medium text-slate-800">{booking.conditionNote}</p>
          </div>
        )}

        <div className="col-span-2 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Amount</span>
          <span className="text-sm font-bold text-slate-900 tabular-nums">
            {booking.price != null ? `₹${booking.price}` : '—'}
          </span>
        </div>
      </div>

      {/* Dashed ticket divider + footer */}
      <div className="border-t border-dashed border-slate-200 bg-slate-50/50 px-4 py-2.5">
        <p className="text-center text-xs font-medium text-slate-500">
          Counter par yeh Booking ID dikhayein.
        </p>
      </div>
    </div>
  );
}
