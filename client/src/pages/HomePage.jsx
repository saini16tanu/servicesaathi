// Customer landing page for Sharma Auto Service, powered by ServiceSaathi.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bike, Car, Clock } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import CallPanel from '../components/CallPanel.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import PriceList from '../components/PriceList.jsx';
import VisitUs from '../components/VisitUs.jsx';

export default function HomePage() {
  const [centre, setCentre] = useState(null); // name, address, timings, prices from the server

  // Load service centre info once when the page opens.
  useEffect(() => {
    fetch('/api/centre')
      .then((res) => res.json())
      .then(setCentre)
      .catch((err) => console.error('Could not load centre info:', err));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* ----- Top bar ----- */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo />
          <nav className="flex gap-5 text-sm font-medium text-slate-600">
            <a href="#prices" className="hover:text-brand-700">Prices</a>
            <a href="#timings" className="hover:text-brand-700">Timings</a>
          </nav>
        </div>
      </header>

      {/* ----- Hero: name, tagline and the call box ----- */}
      <section className="bg-linear-to-b from-brand-50 to-slate-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
              Hindi AI Receptionist
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Sharma Auto Service, <span className="text-brand-600">Hapur</span>
            </h1>
            <p className="mt-4 text-2xl font-semibold text-slate-800">Call karo, AI turant booking karegi.</p>
            <p className="mt-3 text-slate-600">
              Talk to Priya, our AI receptionist, in Hindi. Ask prices and timings, and book your bike, scooter or car
              service in one quick call.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-600">
              <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm"><Bike size={16} /> Bike & Scooter</span>
              <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm"><Car size={16} /> Car</span>
              <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm"><Clock size={16} /> 9 AM – 7 PM, Tuesday band</span>
            </div>
          </div>

          <CallPanel />
        </div>
      </section>

      <HowItWorks />
      <PriceList services={centre?.services} />
      <VisitUs centre={centre} />

      {/* ----- Footer ----- */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
          <p>
            Powered by <span className="font-semibold text-slate-700">ServiceSaathi</span> · AI receptionist for service centres
          </p>
          <Link to="/login" className="underline hover:text-slate-800">Owner login</Link>
        </div>
      </footer>
    </div>
  );
}
