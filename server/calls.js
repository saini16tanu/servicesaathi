// Saves one call log: cleans the transcript, asks Gemini for a summary, stores it in MongoDB.

import mongoose from 'mongoose';
import Call from './models/Call.js';
import Booking from './models/Booking.js';
import { summarizeCall } from './summarize.js';

const MAX_LINES = 300; // a safety limit so nobody can send a huge transcript

export async function saveCall(input) {
  // 1. Keep only valid lines: { speaker: "customer" | "priya", text: "..." }
  const transcript = (Array.isArray(input.transcript) ? input.transcript : [])
    .slice(0, MAX_LINES)
    .filter((line) => ['customer', 'priya'].includes(line?.speaker) && typeof line.text === 'string')
    .map((line) => ({ speaker: line.speaker, text: line.text.trim().slice(0, 2000) }))
    .filter((line) => line.text);

  if (transcript.length === 0) {
    return { success: false, error: 'Empty transcript' };
  }

  // 2. Was a real booking made in this call?
  let bookingId = null;
  if (mongoose.isValidObjectId(input.bookingId) && (await Booking.exists({ _id: input.bookingId }))) {
    bookingId = input.bookingId;
  }

  // 3. Ask Gemini for summary + lead type. If Gemini fails, still save the call.
  let ai = { summary: 'Summary not available.', leadType: 'just asking', vehicle: '', service: '' };
  try {
    ai = await summarizeCall(transcript);
  } catch (err) {
    console.error('Summary error:', err.message);
  }

  // The database knows for sure if a booking happened, so trust it over the AI.
  let leadType = ai.leadType;
  if (bookingId) leadType = 'booked';
  else if (leadType === 'booked') leadType = 'interested';

  // 4. Save it.
  const call = await Call.create({
    transcript,
    summary: ai.summary,
    leadType,
    vehicle: ai.vehicle || '',
    service: ai.service || '',
    bookingId,
    durationSeconds: Math.max(0, Math.round(Number(input.durationSeconds) || 0)),
  });

  return { success: true, id: call._id.toString(), leadType, summary: call.summary };
}
