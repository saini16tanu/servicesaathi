// "How it works" in 3 simple steps.
import { Phone, MessageCircle, CalendarCheck } from 'lucide-react';

const STEPS = [
  { icon: Phone, title: 'Call karein', text: 'Upar "Call AI" button dabayein. Koi app ya number nahi chahiye.' },
  { icon: MessageCircle, title: 'Hindi mein baat karein', text: 'Priya se price, timing ya service ke baare mein poochhein.' },
  { icon: CalendarCheck, title: 'Booking confirmed', text: 'Apna din aur time chunein. Priya turant slot book kar degi.' },
];

export default function HowItWorks() {
  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">How it works</h2>
        <p className="mt-2 text-center text-slate-500">3 aasaan steps mein service book karein</p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <step.icon size={22} />
                </div>
                <span className="text-sm font-semibold text-brand-600">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
