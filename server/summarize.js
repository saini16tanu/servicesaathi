// After a call ends, a normal Gemini text model reads the transcript
// and gives back a short summary, lead type, vehicle and service as JSON.

import { GoogleGenAI } from '@google/genai';

// Fast and cheap stable text model (from the official Gemini models page, Dec 2026).
const SUMMARY_MODEL = 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// The exact JSON shape we want back from Gemini.
const summarySchema = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Short summary of the call in English, maximum 2 lines.' },
    leadType: {
      type: 'string',
      enum: ['booked', 'interested', 'just asking'],
      description:
        'booked = an appointment was booked in this call. ' +
        'interested = customer talked about getting a service for their own vehicle (asked its price, a slot, or said they will come/call back) but did not book. ' +
        'just asking = general question only (timings, address, a price) with no sign they want the service soon.',
    },
    vehicle: { type: 'string', description: 'Vehicle model and type the customer talked about, e.g. "Honda Activa (scooter)". Empty string if none.' },
    service: { type: 'string', description: 'Service the customer talked about, e.g. "General Service". Empty string if none.' },
  },
  required: ['summary', 'leadType', 'vehicle', 'service'],
};

export async function summarizeCall(transcript) {
  // Turn the transcript into plain text lines.
  const conversation = transcript
    .map((line) => `${line.speaker === 'customer' ? 'Customer' : 'Priya'}: ${line.text}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: SUMMARY_MODEL,
    contents:
      'This is a phone call between a customer and Priya, the AI receptionist of Sharma Auto Service, Hapur ' +
      '(bike/scooter/car service centre). The call may be in Hindi, Hinglish, English or any other Indian language.\n' +
      'Read it and fill the JSON fields. ALWAYS write the summary, vehicle and service in simple English,\n' +
      'whatever language the call was in.\n\n' +
      conversation,
    config: {
      responseMimeType: 'application/json', // ask for JSON, not normal text
      responseJsonSchema: summarySchema,
    },
  });

  return JSON.parse(response.text);
}
