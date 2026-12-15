// Munshi APIs. This router is mounted inside ownerRoutes.js, so every request
// has already passed requireOwner (valid owner JWT). Customers can never reach these.
//   GET  /api/owner/munshi/token        -> short-lived Gemini Live token for Munshi
//   POST /api/owner/munshi/tools/:name  -> run one of Munshi's tools

import express from 'express';
import { GoogleGenAI, Modality } from '@google/genai';
import { MODEL } from './receptionist.js';
import { MUNSHI_VOICE, buildMunshiPrompt, munshiTools } from './munshi.js';
import { munshiToolFunctions } from './munshiData.js';
import { munshiTokenLimit } from './rateLimits.js';

const router = express.Router();

// Same safe setup as Priya: the real API key stays on the server.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { apiVersion: 'v1beta' },
});

router.get('/token', munshiTokenLimit, async (req, res) => {
  try {
    const now = Date.now();
    const token = await ai.authTokens.create({
      config: {
        uses: 1, // one session only
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        // Lock Munshi's prompt, voice and tools inside the token.
        liveConnectConstraints: {
          model: MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: buildMunshiPrompt(),
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: MUNSHI_VOICE } } },
            tools: munshiTools,
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
      },
    });
    res.json({ token: token.name, model: MODEL });
  } catch (err) {
    console.error('Could not create Munshi token:', err.message);
    res.status(500).json({ error: 'Could not create token' });
  }
});

router.post('/tools/:name', async (req, res) => {
  const run = munshiToolFunctions[req.params.name];
  if (!run) return res.status(404).json({ error: `Unknown tool: ${req.params.name}` });
  try {
    const result = await run(req.body || {});
    if (req.params.name === 'update_booking_status' && result.success) {
      console.log('Munshi updated booking:', result.booking.bookingId, '->', result.booking.status);
    }
    res.json(result);
  } catch (err) {
    console.error('Munshi tool error:', err.message);
    res.status(500).json({ error: 'Server error, please try again.' });
  }
});

export default router;
