import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { startCall } from '../liveCall.js';
import BookingCard from '../components/BookingCard.jsx';

export default function CallPage() {
  // 'idle' = no call, 'connecting' = starting, 'active' = call is on
  const [callState, setCallState] = useState('idle');
  const [status, setStatus] = useState('Button dabaiye aur AI receptionist se baat kijiye');
  const [bookings, setBookings] = useState([]); // bookings made in calls
  const endCallRef = useRef(null); // keeps the "hang up" function

  async function handleClick() {
    // If a call is on, this button hangs up.
    if (callState === 'active') {
      endCallRef.current?.();
      return;
    }

    setCallState('connecting');
    setStatus('Connect ho raha hai...');
    try {
      endCallRef.current = await startCall({
        onStatus: setStatus,
        onEnd: () => {
          setCallState('idle');
          setStatus('Call khatam ho gayi');
        },
        // Newest booking first.
        onBooking: (booking) => setBookings((old) => [booking, ...old]),
      });
      setCallState('active');
    } catch (err) {
      console.error(err);
      setCallState('idle');
      setStatus('Error: ' + err.message);
    }
  }

  const buttonText = {
    idle: 'Call AI',
    connecting: 'Connecting...',
    active: 'End Call',
  }[callState];

  const buttonColor = callState === 'active'
    ? 'bg-red-600 hover:bg-red-700'
    : 'bg-green-600 hover:bg-green-700';

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <main className="flex-1 flex flex-col items-center justify-center gap-8 p-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-800">ServiceSaathi</h1>
          <p className="mt-2 text-slate-600">Sharma Auto Service, Hapur – AI Receptionist</p>
        </div>

        <button
          onClick={handleClick}
          disabled={callState === 'connecting'}
          className={`w-48 h-48 rounded-full text-white text-2xl font-semibold shadow-lg transition disabled:opacity-60 ${buttonColor} ${callState === 'active' ? 'animate-pulse' : ''}`}
        >
          {buttonText}
        </button>

        <p className="text-lg text-slate-700 text-center">{status}</p>
        <p className="text-sm text-slate-500">Tip: Headphones lagayenge to awaaz aur saaf aayegi.</p>

        {/* Green cards for bookings made by Priya */}
        {bookings.map((booking) => (
          <BookingCard key={booking.id} booking={booking} />
        ))}
      </main>

      {/* Small link for the service centre owner */}
      <footer className="py-4 text-center">
        <Link to="/login" className="text-sm text-slate-500 hover:text-slate-800 underline">
          Owner login
        </Link>
      </footer>
    </div>
  );
}
