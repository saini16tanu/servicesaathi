// ServiceSaathi server.
// Its only job today: keep the Gemini API key safe and give the browser
// a short-lived "ephemeral token" that can be used for one voice call.

import 'dotenv/config'; // reads server/.env into process.env
import express from 'express';
import { GoogleGenAI, Modality } from '@google/genai';
import { MODEL, VOICE, SYSTEM_PROMPT } from './receptionist.js';

const app = express();
// Not 5000: on Mac, port 5000 is already used by AirPlay Receiver.
const PORT = 5001;

// Stop early with a clear message if the key is missing.
if (!process.env.GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is empty. Please fill it in server/.env');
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

        // Lock the model and the receptionist settings inside the token,
        // so nobody can use this token for anything else.
        liveConnectConstraints: {
          model: MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: SYSTEM_PROMPT,
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
            },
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

// In Express 5 this callback also runs when starting fails, so check the error.
app.listen(PORT, (err) => {
  if (err) {
    console.error(`Server could not start on port ${PORT}:`, err.message);
    process.exit(1);
  }
  console.log(`Server running at http://localhost:${PORT}`);
});
