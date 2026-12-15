// Rate limiting: how many requests one IP address can make in a time window.
// This stops someone from spamming our APIs and using up our Gemini free quota.
// Counts are kept in server memory, so they reset when the server restarts.

import { rateLimit } from 'express-rate-limit';

// Small helper so every limit looks the same.
function makeLimit(maxRequests, minutes, message) {
  return rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: maxRequests,
    standardHeaders: 'draft-8', // tells the browser how long to wait
    legacyHeaders: false,
    message: { success: false, error: message }, // JSON reply when the limit is crossed (status 429)
  });
}

// New voice calls (each one creates a Gemini Live session).
export const tokenLimit = makeLimit(5, 10, 'Bahut zyada calls ho gayi hain. Kripya 10 minute baad dobara try karein.');

// Saving call logs (each one uses the Gemini text model for the summary).
export const callLogLimit = makeLimit(10, 10, 'Too many call logs from this IP. Please try again later.');

// Bookings can also be sent straight to our API, so limit them too.
export const bookingLimit = makeLimit(10, 10, 'Too many booking requests from this IP. Please try again later.');

// Owner login: slows down password guessing.
export const loginLimit = makeLimit(10, 15, 'Too many login attempts. Please wait 15 minutes.');

// Owner's Munshi sessions (each one also creates a Gemini Live session).
export const munshiTokenLimit = makeLimit(5, 10, 'Sharma ji, bahut zyada baar Munshi ko bulaya gaya. Kripya 10 minute baad dobara try karein.');
