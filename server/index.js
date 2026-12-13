// ServiceSaathi server.
// 1. Keeps the Gemini API key safe and gives the browser a short-lived token.
// 2. Gives APIs to check free slots and save bookings in MongoDB.

import 'dotenv/config'; // reads server/.env into process.env
import express from 'express';
import mongoose from 'mongoose';
import { GoogleGenAI, Modality } from '@google/genai';
import { MODEL, VOICE, buildSystemPrompt } from './receptionist.js';
import { tools } from './tools.js';
import { getAvailableSlots, createBooking } from './booking.js';
import Booking from './models/Booking.js';

const app = express();
app.use(express.json()); // lets us read JSON sent by the browser

// Not 5000: on Mac, port 5000 is already used by AirPlay Receiver.
const PORT = 5001;

// Stop early with a clear message if a value is missing.
if (!process.env.GEMINI_API_KEY || !process.env.MONGODB_URI) {
  console.error('GEMINI_API_KEY or MONGODB_URI is empty. Please fill them in server/.env');
  process.exit(1);
}

// Gemini client. The real API key stays here on the server only.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { apiVersion: 'v1beta' },
});

// Simple check to see if the server is running.
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// The browser calls this when the user presses "Call AI".
app.get('/api/token', async (req, res) => {
  try {
    const now = Date.now();

    const token = await ai.authTokens.create({
      config: {
        uses: 1, // token works for only one call
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(), // call can last max 30 min
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(), // must start call within 1 min

        // Lock the model, prompt, voice and tools inside the token,
        // so nobody can use this token for anything else.
        liveConnectConstraints: {
          model: MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: buildSystemPrompt(),
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
            },
            tools,
          },
        },
      },
    });

    // token.name is the temporary key the browser will use.
    res.json({ token: token.name, model: MODEL });
  } catch (err) {
    console.error('Could not create token:', err.message);
    res.status(500).json({ error: 'Could not create token' });
  }
});

// Tool 1: free slots for a date. Example: /api/slots?date=2026-12-14
app.get('/api/slots', async (req, res) => {
  try {
    res.json(await getAvailableSlots(String(req.query.date || '')));
  } catch (err) {
    console.error('Slots error:', err.message);
    res.status(500).json({ available: false, reason: 'Server error, please try again.' });
  }
});

// Tool 2: save a booking.
app.post('/api/bookings', async (req, res) => {
  try {
    const result = await createBooking(req.body || {});
    if (result.success) console.log('New booking:', result.booking.name, result.booking.date, result.booking.time);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err) {
    console.error('Booking error:', err.message);
    res.status(500).json({ success: false, error: 'Server error, please try again.' });
  }
});

// Latest 20 bookings, handy for testing in the browser.
app.get('/api/bookings', async (req, res) => {
  const bookings = await Booking.find().sort({ createdAt: -1 }).limit(20);
  res.json(bookings);
});

// Connect to MongoDB first (database "servicesaathi"), then start the server.
try {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'servicesaathi' });
  console.log('Connected to MongoDB');
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}

// In Express 5 this callback also runs when starting fails, so check the error.
app.listen(PORT, (err) => {
  if (err) {
    console.error(`Server could not start on port ${PORT}:`, err.message);
    process.exit(1);
  }
  console.log(`Server running at http://localhost:${PORT}`);
});
