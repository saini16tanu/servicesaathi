// Munshi panel on the dashboard: status line, live transcript and a red End button.
// It starts the voice session as soon as it opens.
import { useEffect, useRef, useState } from 'react';
import { PhoneOff, X } from 'lucide-react';
import { startMunshi } from '../munshiCall.js';
import CallStatus from './CallStatus.jsx';
import LiveTranscript from './LiveTranscript.jsx';

const MUNSHI_LABELS = {
  connecting: 'Connecting...',
  listening: 'Sun raha hai...',
  speaking: 'Bol raha hai...',
  working: 'Check kar raha hai...',
};

export default function MunshiPanel({ onClose, onBookingChanged, onLoggedOut }) {
  const [active, setActive] = useState(true); // false after the session ends
  const [phase, setPhase] = useState('connecting');
  const [transcript, setTranscript] = useState([]);
  const [error, setError] = useState('');
  const endRef = useRef(null); // keeps the "end session" function

  // Keep the latest callbacks without restarting the session when the dashboard re-renders.
  const callbacks = useRef({ onBookingChanged, onLoggedOut });
  useEffect(() => {
    callbacks.current = { onBookingChanged, onLoggedOut };
  });

  // Start once when the panel opens. End the session if the panel closes (or the owner logs out).
  useEffect(() => {
    let closed = false;

    // Tiny delay: in development React mounts the panel twice quickly,
    // and this makes sure only one Munshi session (one token) is started.
    const timer = setTimeout(() => {
      startMunshi({
        onPhase: setPhase,
        onTranscript: setTranscript,
        onBookingChanged: () => callbacks.current.onBookingChanged(),
        onError: setError,
        onEnd: () => setActive(false),
      })
        .then((end) => {
          if (closed) end(); // panel was closed while connecting
          else endRef.current = end;
        })
        .catch((err) => {
          if (err.message === 'LOGGED_OUT') return callbacks.current.onLoggedOut();
          setError(err.message);
          setActive(false);
        });
    }, 0);

    return () => {
      closed = true;
      clearTimeout(timer);
      endRef.current?.();
    };
  }, []);

  // End the session. If it is still connecting, just close the panel
  // (the cleanup above ends the session as soon as it connects).
  function handleEnd() {
    if (endRef.current) endRef.current();
    else onClose();
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">Munshi</h2>
        {!active && (
          <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="space-y-3">
        {active && <CallStatus phase={phase} labels={MUNSHI_LABELS} />}
        <LiveTranscript lines={transcript} aiSpeaker="munshi" aiLabel="Munshi (AI)" userLabel="Sharma ji" />

        {active ? (
          <button
            onClick={handleEnd}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 font-semibold text-white shadow-sm hover:bg-red-700"
          >
            <PhoneOff size={18} /> End
          </button>
        ) : (
          <p className="text-center text-sm text-slate-500">Munshi se baat khatam ho gayi.</p>
        )}
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </section>
  );
}
