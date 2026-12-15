// Shows what is happening in the call, with a small animation.
import { Loader2 } from 'lucide-react';

const LABELS = {
  connecting: 'Connecting...',
  listening: 'Priya sun rahi hai...',
  speaking: 'Priya bol rahi hai...',
  working: 'Priya check kar rahi hai...',
};

// 5 bars that go up and down, each a little later than the one before.
function SoundWave() {
  return (
    <div className="flex h-6 items-center gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="h-full w-1 origin-center animate-wave rounded-full bg-brand-600"
          style={{ animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </div>
  );
}

// A circle that pulses softly, like it is waiting for you to speak.
function ListeningDot() {
  return (
    <span className="relative flex h-6 w-6 items-center justify-center">
      <span className="absolute h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
      <span className="h-3 w-3 rounded-full bg-green-500" />
    </span>
  );
}

// labels is optional: Munshi passes its own words, Priya uses LABELS above.
export default function CallStatus({ phase, labels = LABELS }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-full bg-slate-100 px-4 py-2">
      {phase === 'speaking' && <SoundWave />}
      {phase === 'listening' && <ListeningDot />}
      {(phase === 'connecting' || phase === 'working') && (
        <Loader2 size={22} className="animate-spin text-brand-600" />
      )}
      <span className="text-sm font-medium text-slate-700">{labels[phase]}</span>
    </div>
  );
}
