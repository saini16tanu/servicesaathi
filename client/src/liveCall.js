// One voice call with the Gemini Live API.
// Flow: get token from our server -> connect to Gemini -> send mic audio -> play AI audio.
// When the call ends, the transcript is sent to the server to make a call log.

import { GoogleGenAI, Modality } from '@google/genai';
import { startMic } from './audio/mic.js';
import { createPlayer } from './audio/player.js';
import { runTool } from './tools.js';

export async function startCall({ onStatus, onEnd, onBooking }) {
  // 1. Ask our own server for a short-lived token (the real API key never comes here).
  const res = await fetch('/api/token');
  if (!res.ok) throw new Error('Server se token nahi mila. Kya server chal raha hai?');
  const { token, model } = await res.json();

  // 2. Use the token like an API key. It only works for this one Live call.
  const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1beta' } });
  const player = createPlayer();
  let stopMic = null;
  let ended = false;

  // For the call log.
  const startedAt = Date.now();
  const transcript = []; // [{ speaker: "customer" | "priya", text: "..." }]
  let bookingId = null; // set if Priya books an appointment in this call

  // Transcription text comes in small pieces. Join pieces from the same speaker into one line.
  function addToTranscript(speaker, text) {
    if (!text) return;
    const last = transcript[transcript.length - 1];
    if (last && last.speaker === speaker) last.text += text;
    else transcript.push({ speaker, text });
  }

  // Clean up everything when the call ends (by us or by Gemini).
  function cleanup() {
    if (ended) return;
    ended = true;
    if (stopMic) stopMic();
    player.close();
    onEnd();
    saveCallLog();
  }

  // Send the transcript to our server. The server makes the AI summary and saves it.
  function saveCallLog() {
    if (transcript.length === 0) return; // nothing was said
    fetch('/api/calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        bookingId,
        durationSeconds: Math.round((Date.now() - startedAt) / 1000),
      }),
    }).catch((err) => console.error('Could not save call log:', err));
  }

  const session = await ai.live.connect({
    model,
    // Receptionist prompt and voice are already locked inside the token by the server.
    config: { responseModalities: [Modality.AUDIO] },
    callbacks: {
      onopen: () => onStatus('Connected'),

      onmessage: (message) => {
        // Gemini wants us to run a tool (check slots / book appointment).
        if (message.toolCall) {
          handleToolCalls(message.toolCall.functionCalls || []);
          return;
        }

        const content = message.serverContent;
        if (!content) return;

        // Text of what the customer said (input) and what Priya said (output).
        addToTranscript('customer', content.inputTranscription?.text);
        addToTranscript('priya', content.outputTranscription?.text);

        // User started speaking while AI was talking -> stop AI voice right away.
        if (content.interrupted) {
          player.stopAll();
          return;
        }

        // AI audio comes in small pieces. Play each one.
        const parts = content.modelTurn?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            player.play(part.inlineData.data);
          }
        }
      },

      onerror: (e) => {
        console.error('Live API error:', e);
        onStatus('Error: ' + (e.message || 'connection problem'));
      },

      onclose: (e) => {
        console.log('Call closed:', e.reason);
        cleanup();
      },
    },
  });

  // Run each tool Gemini asked for, then send all results back in one reply.
  async function handleToolCalls(calls) {
    const functionResponses = [];
    for (const call of calls) {
      onStatus(call.name === 'book_appointment' ? 'Booking ho rahi hai...' : 'Slots check ho rahe hain...');
      const result = await runTool(call.name, call.args);

      // Show the green card on the page when a booking is saved.
      if (call.name === 'book_appointment' && result.success) {
        bookingId = result.booking.id; // remember it for the call log
        onBooking(result.booking);
      }
      functionResponses.push({ id: call.id, name: call.name, response: result });
    }

    if (ended) return; // call was closed while we were waiting
    session.sendToolResponse({ functionResponses });
    onStatus('Call chal rahi hai... boliye!');
  }

  // 3. Start the mic and send every chunk to Gemini.
  try {
    stopMic = await startMic((base64, sampleRate) => {
      session.sendRealtimeInput({
        audio: { data: base64, mimeType: `audio/pcm;rate=${sampleRate}` },
      });
    });
  } catch (err) {
    // For example: user clicked "Block" on the mic permission popup.
    session.close();
    throw new Error('Microphone nahi mila ya permission nahi di: ' + err.message);
  }

  // 4. Tell the AI a customer has called, so it greets first.
  session.sendRealtimeInput({ text: 'Ek customer ne abhi call kiya hai. Unhe greet karo.' });
  onStatus('Call chal rahi hai... boliye!');

  // Return a function the page can use to hang up.
  return function endCall() {
    session.close();
    cleanup();
  };
}
