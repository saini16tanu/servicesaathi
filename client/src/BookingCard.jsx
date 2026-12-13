// Small green card that shows one confirmed booking.

// "14:00" -> "2:00 PM"
function formatTime(time) {
  const hour = Number(time.slice(0, 2));
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:00 ${suffix}`;
}

// "2026-12-14" -> "Mon, 14 Dec 2026"
function formatDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export default function BookingCard({ booking }) {
  return (
    <div className="w-full max-w-sm rounded-xl border border-green-300 bg-green-50 p-4 shadow-sm">
      <p className="mb-2 font-semibold text-green-800">✅ Booking Confirmed</p>
      <div className="space-y-1 text-sm text-slate-700">
        <p><b>Name:</b> {booking.name}</p>
        <p><b>Phone:</b> {booking.phone}</p>
        <p><b>Vehicle:</b> {booking.vehicleModel} ({booking.vehicleType})</p>
        <p><b>Service:</b> {booking.service} – ₹{booking.price}</p>
        <p><b>When:</b> {formatDate(booking.date)}, {formatTime(booking.time)}</p>
      </div>
    </div>
  );
}
