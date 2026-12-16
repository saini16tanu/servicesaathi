// The two "tools" (functions) Gemini is allowed to call during a call.
// Gemini only asks for them; the browser runs them by calling our server API.

import { Behavior } from '@google/genai';
import { services } from './data/serviceCentre.js';

// Every service name we offer, used as the allowed list for "service".
const serviceNames = [...new Set([...services.bike, ...services.car].map((s) => s.name))];

export const tools = [
  {
    functionDeclarations: [
      {
        name: 'check_available_slots',
        description: 'Get the free 1-hour booking slots for a date at Sharma Auto Service.',
        behavior: Behavior.BLOCKING, // Priya waits for the answer before speaking
        parametersJsonSchema: {
          type: 'object',
          properties: {
            date: { type: 'string', description: 'Date in YYYY-MM-DD format, e.g. 2026-12-14' },
          },
          required: ['date'],
        },
      },
      {
        name: 'book_appointment',
        description: 'Book a service appointment. Call only after the customer has confirmed all details.',
        behavior: Behavior.BLOCKING,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Customer name' },
            phone: { type: 'string', description: '10-digit mobile number, digits only' },
            vehicleType: { type: 'string', enum: ['bike', 'scooter', 'car'] },
            vehicleModel: { type: 'string', description: 'e.g. Hero Splendor, Honda Activa, Maruti Swift' },
            service: { type: 'string', enum: serviceNames },
            date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
            time: { type: 'string', description: 'Slot start time in 24-hour HH:MM, e.g. 09:00, 14:00' },
            conditionNote: { type: 'string', description: 'Short simple English note of the special problem, if any (e.g. "Engine not starting since morning")' },
            urgent: { type: 'boolean', description: 'True only for serious/unsafe issues like water in engine, brake failure, smoke/burning smell, or fuel leak' },
          },
          required: ['name', 'phone', 'vehicleType', 'vehicleModel', 'service', 'date', 'time'],
        },
      },
    ],
  },
];
