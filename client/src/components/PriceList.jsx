// Service price list with Bike/Scooter and Car tabs.
// The prices come from the server (server/data/serviceCentre.js), so they always match what Priya says.
import { useState } from 'react';
import { Bike, Car } from 'lucide-react';

const TABS = [
  { key: 'bike', label: 'Bike / Scooter', icon: Bike },
  { key: 'car', label: 'Car', icon: Car },
];

export default function PriceList({ services }) {
  const [tab, setTab] = useState('bike');
  const list = services?.[tab] || [];

  return (
    <section id="prices" className="scroll-mt-20 py-16">
      <div className="mx-auto max-w-4xl px-4">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Service Price List</h2>
        <p className="mt-2 text-center text-slate-500">Saaf daam, koi hidden charge nahi</p>

        {/* Tabs */}
        <div className="mx-auto mt-8 flex w-fit rounded-xl bg-slate-200/70 p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === t.key ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <t.icon size={18} /> {t.label}
            </button>
          ))}
        </div>

        {/* Price rows */}
        <div className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {!services && <p className="p-6 text-center text-sm text-slate-400">Loading prices...</p>}
          {list.map((s) => (
            <div key={s.name} className="flex items-start justify-between gap-4 p-4 sm:px-6">
              <div>
                <p className="font-medium text-slate-900">{s.name}</p>
                {s.note && <p className="mt-0.5 text-sm text-slate-500">{s.note}</p>}
              </div>
              <p className="shrink-0 text-lg font-bold text-brand-700">₹{s.price}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-400">Parts aur extra kaam ka charge alag se, mechanic gaadi dekh kar batayenge.</p>
      </div>
    </section>
  );
}
