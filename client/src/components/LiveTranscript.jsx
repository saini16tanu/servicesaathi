// Live chat view of the call: customer on the left, Priya on the right.
import { useEffect, useRef } from 'react';

// aiSpeaker / aiLabel / userLabel are optional: Munshi passes its own, Priya uses the defaults.
export default function LiveTranscript({ lines, aiSpeaker = 'priya', aiLabel = 'Priya (AI)', userLabel = 'Aap' }) {
  const boxRef = useRef(null);

  // Every time new text comes, scroll to the bottom so the latest line is visible.
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [lines]);

  return (
    <div ref={boxRef} className="h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 sm:h-72">
      {lines.length === 0 && (
        <p className="pt-24 text-center text-sm text-slate-400">Baat-cheet yahan dikhegi...</p>
      )}

      {lines.map((line, i) => {
        const isPriya = line.speaker === aiSpeaker; // AI on the right
        return (
          <div key={i} className={`flex ${isPriya ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                isPriya ? 'rounded-br-sm bg-brand-600 text-white' : 'rounded-bl-sm bg-white text-slate-800'
              }`}
            >
              <p className={`mb-0.5 text-[11px] font-semibold ${isPriya ? 'text-brand-100' : 'text-slate-400'}`}>
                {isPriya ? aiLabel : userLabel}
              </p>
              {line.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}
