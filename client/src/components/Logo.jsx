// Our own simple logo: a wrench icon in an orange square + the name.
import { Wrench } from 'lucide-react';

export default function Logo({ title = 'Sharma Auto Service', subtitle = 'Hapur' }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
        <Wrench size={20} />
      </div>
      <div className="leading-tight">
        <p className="font-bold text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}
