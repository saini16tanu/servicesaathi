// One voice session with Munshi (owner only). Works the same way as liveCall.js (Priya),
// but the token and the tools need the owner login, and no call log is saved.
//
// Callbacks:
//   onPhase("listening" | "speaking" | "working")
//   onTranscript([{ speaker: "owner" | "munshi", text }])
//   onBookingChanged()   - Munshi completed or cancelled a booking, so the dashboard should reload
//   onError(message)
//   onEnd()

import { GoogleGenAI, Modality } from '@google/genai';
import { startMic } from './audio/mic.js';
import { createPlayer } from './audio/player.js';
import { getToken, ownerFetch } from './ownerApi.js';

// Run one of Munshi's tools on our server (with the owner token).
async function runMunshiTool(name, args = {}) {
  try {
    return await ownerFetch(`/munshi/tools/${name}`, { method: 'POST', body: JSON.stringify(args) });
  } catch (err) {
    return { error: err.message === 'LOGGED_OUT' ? 'Owner session expired. Please login again.' : err.message };
  }
}

export async function startMunshi({ onPhase, onTranscript, onBookingChanged, onError, onEnd }) {
  // 1. Get a short-lived token. Only works with a valid owner login.
  const res = await fetch('/api/owner/munshi/token', {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (res.status === 401) throw new Error('LOGGED_OUT');
  if (res.status === 429) throw new Error((await res.json()).error); // rate limit message
  if (!res.ok) throw new Error('Server se token nahi mila. Kya server chal raha hai?');
  const { token, model } = await res.json();

  // 2. Connect to Gemini Live with the token (prompt, voice and tools are locked in it).
  const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1beta' } });
  let stopMic = null;
  let ended = false;

  let speaking = false;
  let working = false;
  function updatePhase() {
    if (ended) return;
    onPhase(working ? 'working' : speaking ? 'speaking' : 'listening');
  }

  const player = createPlayer((isSpeaking) => {
    speaking = isSpeaking;
    updatePhase();
  });

  // Join small transcription pieces from the same speaker into one line.
  const transcript = [];
  function addToTranscript(speaker, text) {
    if (!text) return;
    const last = transcript[transcript.length - 1];
    if (last && last.speaker === speaker) last.text += text;
    else transcript.push({ speaker, text });
    onTranscript(transcript.map((line) => ({ ...line })));
  }

  function cleanup() {
    if (ended) return;
    ended = true;
    if (stopMic) stopMic();
    player.close();
    onEnd();
  }

  const session = await ai.live.connect({
    model,
    config: { responseModalities: [Modality.AUDIO] },
    callbacks: {
      onmessage: (message) => {
        if (message.toolCall) {
          handleToolCalls(message.toolCall.functionCalls || []);
          return;
        }
        const content = message.serverContent;
        if (!content) return;

        addToTranscript('owner', content.inputTranscription?.text);
        addToTranscript('munshi', content.outputTranscription?.text);

        // Owner started speaking while Munshi was talking -> stop Munshi's voice.
        if (content.interrupted) {
          player.stopAll();
          return;
        }
        for (const part of content.modelTurn?.parts || []) {
          if (part.inlineData?.data) player.play(part.inlineData.data);
        }
      },
      onerror: (e) => {
        console.error('Munshi Live API error:', e);
        onError('Connection problem: ' + (e.message || 'please try again'));
      },
      onclose: () => cleanup(),
    },
  });

  // Run the tools Gemini asked for and send all results back together.
  async function handleToolCalls(calls) {
    working = true;
    updatePhase();
    const functionResponses = [];
    for (const call of calls) {
      const result = await runMunshiTool(call.name, call.args);
      // A booking was completed/cancelled -> refresh the dashboard table and cards.
      if (call.name === 'update_booking_status' && result.success) onBookingChanged();
      functionResponses.push({ id: call.id, name: call.name, response: result });
    }
    working = false;
    updatePhase();
    if (ended) return;
    session.sendToolResponse({ functionResponses });
  }

  // 3. Start the mic and stream it to Gemini.
  try {
    stopMic = await startMic((base64, sampleRate) => {
      session.sendRealtimeInput({ audio: { data: base64, mimeType: `audio/pcm;rate=${sampleRate}` } });
    });
  } catch (err) {
    session.close();
    throw new Error('Microphone nahi mila ya permission nahi di: ' + err.message);
  }

  // 4. Munshi greets first.
  session.sendRealtimeInput({ text: 'Sharma ji ne Munshi ko bulaya hai. Unhe greet karo.' });
  updatePhase();

  return function endMunshi() {
    session.close();
    cleanup();
  };
}
