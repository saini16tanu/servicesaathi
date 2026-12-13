# ServiceSaathi

Hindi AI voice receptionist for bike and car service centres in India (college project).
Demo centre: **Sharma Auto Service, Hapur**.

## Setup

1. Copy `server/.env.example` to `server/.env` and fill in `GEMINI_API_KEY` (and `MONGODB_URI` later).
2. Start the server:
   ```
   cd server
   npm install
   npm run dev
   ```
3. In a second terminal, start the client:
   ```
   cd client
   npm install
   npm run dev
   ```
4. Open http://localhost:5173 in Chrome and press **Call AI**.

## How it works

- The server keeps the Gemini API key and gives the browser a one-time ephemeral token (`/api/token`).
- The browser connects straight to the Gemini Live API (`gemini-4-live`) with that token. It streams mic audio and plays the AI's voice.
- The receptionist prompt is in `server/receptionist.js`.
