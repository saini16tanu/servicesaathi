// The call box on the landing page: Call AI button, live status,
// live transcript, End Call button and booking cards.
import { useRef, useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import { startCall } from '../liveCall.js';
import CallStatus from './CallStatus.jsx';
import LiveTranscript from './LiveTranscript.jsx';
import BookingCard from './BookingCard.jsx';

export default function CallPanel() {
  // 'idle' = no call yet, 'active' = call is on, 'ended' = call finished
  const [callState, setCallState] = useState('idle');
  const [phase, setPhase] = useState('connecting'); // connecting / listening / speaking / working
  const [transcript, setTranscript] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const endCallRef = useRef(null); // keeps the "hang up" function

  async function handleCall() {
    setError('');
    setTranscript([]);
    setPhase('connecting');
    setCallState('active');
    try {
      endCallRef.current = await startCall({
        onPhase: setPhase,
        onTranscript: setTranscript,
        onBooking: (booking) => setBookings((old) => [booking, ...old]), // newest first
        onError: setError,
        onEnd: () => setCallState('ended'),
      });
    } catch (err) {
      console.error(err);
      setError(err.message);
      setCallState('idle');
    }
  }

  function handleEndCall() {
    endCallRef.current?.();
  }

  const inCall = callState === 'active';

  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-6">
      {inCall ? (
        // ----- During the call -----
        <div className="space-y-4">
          <CallStatus phase={phase} />
          <LiveTranscript lines={transcript} />
          <button
            onClick={handleEndCall}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-semibold text-white shadow-sm hover:bg-red-700"
          >
            <PhoneOff size={20} /> End Call
          </button>
        </div>
      ) : (
        // ----- Before or after a call -----
        <div className="flex flex-col items-center text-center">
          <div className="relative p-3">
            {/* soft glowing ring behind the button */}
            <span className="absolute inset-0 animate-pulse rounded-full bg-brand-500/15" />
            <button
              onClick={handleCall}
              className="relative flex h-36 w-36 flex-col items-center justify-center gap-1 rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-700 sm:h-40 sm:w-40"
            >
              <Phone size={34} />
              <span className="text-lg font-semibold">Call AI</span>
            </button>
          </div>
          <p className="mt-4 text-sm text-slate-600">
            {callState === 'ended' ? 'Call khatam ho gayi. Dobara call kar sakte hain.' : 'Mic ki permission dein aur Hindi mein baat karein'}
          </p>
          <p className="mt-1 text-xs text-slate-400">Tip: Headphones se awaaz aur saaf aayegi</p>

          {/* Show the last call's chat after it ends */}
          {callState === 'ended' && transcript.length > 0 && (
            <div className="mt-4 w-full text-left">
              <LiveTranscript lines={transcript} />
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Green cards for bookings made by Priya */}
      {bookings.length > 0 && (
        <div className="mt-4 space-y-3">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}
