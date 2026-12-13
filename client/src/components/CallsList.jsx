// Recent calls with a coloured lead badge. Click a call to see the full transcript.
import { useState } from 'react';
import { formatDateTime, formatDuration } from '../format.js';

const BADGE_COLORS = {
  booked: 'bg-green-100 text-green-800',
  interested: 'bg-amber-100 text-amber-800',
  'just asking': 'bg-slate-100 text-slate-700',
};

function LeadBadge({ type }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${BADGE_COLORS[type] || BADGE_COLORS['just asking']}`}>
      {type}
    </span>
  );
}

export default function CallsList({ calls }) {
  const [openCall, setOpenCall] = useState(null); // the call whose transcript is open

  return (
    <section className="rounded-xl bg-white shadow-sm border border-slate-200">
      <h2 className="border-b border-slate-200 p-4 text-lg font-semibold text-slate-800">Recent Calls</h2>

      {calls.length === 0 ? (
        <p className="p-6 text-center text-sm text-slate-500">No calls yet. Make a call from the customer page.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {calls.map((call) => (
            <li key={call._id}>
              <button onClick={() => setOpenCall(call)} className="w-full p-4 text-left hover:bg-slate-50">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{formatDateTime(call.createdAt)}</span>
                  <span>·</span>
                  <span>{formatDuration(call.durationSeconds)}</span>
                  <LeadBadge type={call.leadType} />
                </div>
                <p className="mt-1 text-sm text-slate-800">{call.summary}</p>
                {(call.vehicle || call.service) && (
                  <p className="mt-1 text-xs text-slate-500">
                    {[call.vehicle, call.service].filter(Boolean).join(' · ')}
                  </p>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {openCall && <TranscriptModal call={openCall} onClose={() => setOpenCall(null)} />}
    </section>
  );
}

// Popup that shows the whole conversation like a chat.
function TranscriptModal({ call, onClose }) {
  return (
    // Clicking the dark background closes the popup.
    <div onClick={onClose} className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 p-4">
          <div>
            <h3 className="font-semibold text-slate-800">Call transcript</h3>
            <p className="text-xs text-slate-500">
              {formatDateTime(call.createdAt)} · {formatDuration(call.durationSeconds)} · <LeadBadge type={call.leadType} />
            </p>
          </div>
          <button onClick={onClose} className="text-xl leading-none text-slate-400 hover:text-slate-700">✕</button>
        </div>

        <div className="space-y-3 overflow-y-auto p-4">
          {call.transcript.map((line, i) => (
            <div key={i} className={`flex ${line.speaker === 'priya' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                  line.speaker === 'priya' ? 'bg-green-50 text-slate-800' : 'bg-slate-100 text-slate-800'
                }`}
              >
                <p className="mb-0.5 text-xs font-semibold text-slate-500">
                  {line.speaker === 'priya' ? 'Priya (AI)' : 'Customer'}
                </p>
                {line.text}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
