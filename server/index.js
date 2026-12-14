// ServiceSaathi server.
// 1. Keeps the Gemini API key safe and gives the browser a short-lived token.
// 2. Gives APIs to check free slots and save bookings in MongoDB.
// 3. Saves call logs with an AI summary, and gives owner login + dashboard APIs.
// 4. In production, also serves the built React app (client/dist), so everything runs from one URL.

import 'dotenv/config'; // reads server/.env into process.env
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { GoogleGenAI, Modality } from '@google/genai';
import { MODEL, VOICE, buildSystemPrompt } from './receptionist.js';
import { tools } from './tools.js';
import { centre, services } from './data/serviceCentre.js';
import { getAvailableSlots, createBooking } from './booking.js';
import { saveCall } from './calls.js';
import { login } from './auth.js';
import ownerRoutes from './ownerRoutes.js';
import { tokenLimit, callLogLimit, bookingLimit, loginLimit } from './rateLimits.js';

const app = express();
app.use(express.json()); // lets us read JSON sent by the browser

// When deployed behind a hosting proxy (Render, Railway, etc.), set TRUST_PROXY=1 in .env
// so the rate limits see the real visitor IP and not the proxy's IP.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

// Hosting sites like Render give the port in process.env.PORT.
// Locally we use 5001 (not 5000: on Mac, port 5000 is used by AirPlay Receiver).
const PORT = process.env.PORT || 5001;

// Stop early with a clear message if a value is missing.
for (const name of ['GEMINI_API_KEY', 'MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`${name} is empty. Please fill it in server/.env`);
    process.exit(1);
  }
}
if (!process.env.OWNER_EMAIL || !process.env.OWNER_PASSWORD) {
  console.warn('OWNER_EMAIL / OWNER_PASSWORD are empty in server/.env, so owner login will not work.');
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

// Public info for the landing page: name, address, timings and price list.
app.get('/api/centre', (req, res) => {
  const { name, city, address, openHour, closeHour, closedDay } = centre;
  res.json({ name, city, address, openHour, closeHour, closedDay, services });
});

// The browser calls this when the user presses "Call AI".
app.get('/api/token', tokenLimit, async (req, res) => {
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
            // Send us the text of what the customer said and what Priya said.
            inputAudioTranscription: {},
            outputAudioTranscription: {},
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
app.post('/api/bookings', bookingLimit, async (req, res) => {
  try {
    const result = await createBooking(req.body || {});
    if (result.success) console.log('New booking:', result.booking.name, result.booking.date, result.booking.time);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err) {
    console.error('Booking error:', err.message);
    res.status(500).json({ success: false, error: 'Server error, please try again.' });
  }
});

// The browser sends the transcript here when a call ends.
app.post('/api/calls', callLogLimit, async (req, res) => {
  try {
    const result = await saveCall(req.body || {});
    if (result.success) console.log('Call saved:', result.leadType, '-', result.summary);
    res.status(result.success ? 201 : 400).json(result);
  } catch (err) {
    console.error('Call log error:', err.message);
    res.status(500).json({ success: false, error: 'Could not save call' });
  }
});

// Owner login: gives back a JWT. See auth.js.
app.post('/api/login', loginLimit, login);

// All owner dashboard APIs (protected by JWT). See ownerRoutes.js.
app.use('/api/owner', ownerRoutes);

// Unknown /api address -> JSON 404 (so it never returns the React page by mistake).
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API not found' });
});

// ----- Serve the React app (only if it has been built with "npm run build") -----
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.join(__dirname, '..', 'client', 'dist');

if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  // Files like /assets/index-abc123.js, /favicon.svg, /mic-processor.js
  app.use(express.static(clientDist));

  // Any other page (/, /login, /dashboard...) gets index.html, and React Router shows the right page.
  // This is why refreshing /dashboard works.
  app.get('/{*page}', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log('Serving React app from client/dist');
}

// If any API crashes, reply with a simple JSON error instead of an HTML page.
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(500).json({ error: 'Server error' });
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
