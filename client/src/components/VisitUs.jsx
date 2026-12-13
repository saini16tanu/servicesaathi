// Opening hours and address section.
import { Clock, MapPin } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// 9 -> "9:00 AM", 19 -> "7:00 PM"
function hourLabel(hour) {
  return `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
}

export default function VisitUs({ centre }) {
  if (!centre) return null; // wait until data loads
  const hours = `${hourLabel(centre.openHour)} – ${hourLabel(centre.closeHour)}`;

  return (
    <section id="timings" className="scroll-mt-20 bg-white py-16">
      <div className="mx-auto grid max-w-4xl gap-6 px-4 md:grid-cols-2">
        {/* Opening hours */}
        <div className="rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 text-brand-600">
            <Clock size={22} />
            <h2 className="text-lg font-semibold text-slate-900">Opening Hours</h2>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {DAYS.map((day) => {
              const closed = day === centre.closedDay;
              return (
                <li key={day} className="flex justify-between">
                  <span className="text-slate-600">{day}</span>
                  <span className={closed ? 'font-semibold text-red-600' : 'font-medium text-slate-900'}>
                    {closed ? 'Closed' : hours}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Address */}
        <div className="rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 text-brand-600">
            <MapPin size={22} />
            <h2 className="text-lg font-semibold text-slate-900">Visit Us</h2>
          </div>
          <p className="mt-4 font-medium text-slate-900">{centre.name}</p>
          <p className="mt-1 text-sm text-slate-600">{centre.address}</p>
          <div className="mt-6 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
            <b>Booking ke liye:</b> upar "Call AI" dabayein. Har ghante ke slot mein sirf 2 gaadiyan, isliye pehle book karein.
          </div>
        </div>
      </div>
    </section>
  );
}
