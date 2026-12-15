# ServiceSaathi

**A Hindi AI voice receptionist for bike and car service centres in India.**

Demo service centre: **Sharma Auto Service, Hapur**

---

## 1. Product Overview

ServiceSaathi is an AI receptionist that talks to customers on behalf of a small vehicle service centre.
A customer presses one button and speaks in Hindi (or Hinglish) with "Priya", the AI receptionist.
Priya answers questions about prices and timings and books a service slot during the call.
The owner sees every booking and every call (with an AI summary) on a simple web dashboard.

## 2. Problem Statement

- Small bike and car service centres in India get many phone calls, but the owner and mechanics are busy working on vehicles, so calls are missed.
- A missed call is often a lost customer. There is no record of who called or what they wanted, so leads are lost.
- Many customers prefer to just call and speak in Hindi instead of filling forms or installing apps.
- Big CRM and call-centre tools are made for large businesses. They are too costly and complex for a small local workshop.

ServiceSaathi tries to solve this with an AI receptionist that always answers, speaks simple Hindi, books slots, and keeps a log of every call for the owner.

## 3. Startup Inspiration and Funding Reference

This project is inspired by **Flai**, an AI-native CRM and automation platform for automotive (car) dealerships.
Flai raised a **$27M Series A on October 6, 2026**, led by **Base10 Partners**.

Reference: [Flai Raises $27M Series A – The SaaS News](https://www.thesaasnews.com/news/flai-raises-27m-series-a/)

**How ServiceSaathi is different:**

| | Flai | ServiceSaathi |
|---|---|---|
| Target users | Automotive (car) dealerships | Small, independent bike, scooter and car service centres in India |
| Main channel | AI agents inside a dealership CRM | A simple Hindi / Hinglish voice call ("Call AI") in the browser |
| Owner tool | Full CRM | A simple dashboard: bookings, call logs, AI summary, lead type |

ServiceSaathi is a college project. It is not connected to Flai in any way and does not use any of Flai's code, design or branding.

## 4. Open-Source References and Licenses

**Reference project (no code copied):**

- [google-gemini/live-api-web-console](https://github.com/google-gemini/live-api-web-console) – Apache-2.0.
  Used only as a reference to understand the Gemini Live API audio flow (microphone → PCM audio → Live API → audio playback).
  All code in this repository was written for this project. No files were copied from it.

**Main open-source libraries used:**

| Library | Used for | License |
|---|---|---|
| [React](https://react.dev) | Frontend UI | MIT |
| [React Router](https://reactrouter.com) | Pages (`/`, `/login`, `/dashboard`) | MIT |
| [Vite](https://vite.dev) | Frontend dev server and build | MIT |
| [Tailwind CSS](https://tailwindcss.com) | Styling | MIT |
| [lucide-react](https://lucide.dev) | Icons | ISC |
| [Express](https://expressjs.com) | Backend API server | MIT |
| [Mongoose](https://mongoosejs.com) | MongoDB models | MIT |
| [@google/genai](https://github.com/googleapis/js-genai) | Gemini API SDK (Live API and text model) | Apache-2.0 |
| [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) | Owner login token (JWT) | MIT |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | Rate limiting | MIT |
| [dotenv](https://github.com/motdotla/dotenv) | Reading the `.env` file | BSD-2-Clause |

## 5. Features

### Customer side

- Landing page for the service centre with a big **Call AI** button.
- Real-time **Hindi voice call** with the AI receptionist "Priya", in the browser.
- The customer can **interrupt** Priya at any time, like a normal phone call.
- Clear call status: Connecting, *Priya sun rahi hai* (listening), *Priya bol rahi hai* (speaking), *Priya check kar rahi hai* (checking).
- **Live transcript** on screen during the call, shown like a chat.
- Priya answers **prices and timings** only from the service centre's data. She does not make up prices.
- Priya **checks free slots and books an appointment**. She first collects name, phone number, vehicle model and day, and repeats the details once to confirm.
- A green **booking card** appears after a successful booking.
- Price list (Bike/Scooter and Car tabs), opening hours and address.

### Owner side

- Owner **login** (one owner account, JWT based).
- **Dashboard** cards: today's bookings, upcoming bookings, total calls, and conversion % (calls that became bookings).
- **Bookings table** with Today / Upcoming / All filters. The owner can mark a booking as completed or cancelled.
- **Recent calls** with time, duration, a coloured lead badge (booked / interested / just asking) and a 2-line AI summary. Clicking a call shows the full transcript.

### Booking rules and misuse protection

- No bookings on Tuesday (weekly off), outside 9 AM – 7 PM, in the past, or more than 30 days ahead.
- 1-hour slots with at most 2 vehicles per slot.
- One phone number can have only **1 booking per day** and at most **3 upcoming bookings**.
- **Rate limiting** per IP address: new calls (5 per 10 minutes), call logs, bookings and owner login.
- All rules are checked on the server, so they apply even if the AI makes a mistake.
- Note: customers do not log in. In a real product, the phone number would also be verified with an OTP.

## 6. Screenshots

| Home page | How it works | Live call & booking ticket |
|---|---|---|
| ![Home page](screenshots/home.png) | ![How it works](screenshots/how-it-works.png) | ![Live call](screenshots/call.png) |

| Owner login | Owner dashboard |
|---|---|
| ![Owner login](screenshots/login.png) | ![Owner dashboard](screenshots/dashboard.png) |

## 7. Tech Stack

| Part | Technology |
|---|---|
| Frontend | React (Vite), JavaScript, Tailwind CSS, React Router |
| Backend | Node.js, Express |
| Database | MongoDB (Mongoose) |
| Voice AI | Gemini Live API – `gemini-4-live` (native audio) |
| Text AI | Gemini API – `gemini-3.5-flash-lite` (call summary and lead type) |
| Auth | JWT (owner), ephemeral tokens (Gemini Live in the browser) |

## 8. AI Implementation Details

**1. Real-time Hindi voice (Gemini Live API)**
The browser records the microphone as 16-bit PCM audio and streams it to the Gemini Live API (`gemini-4-live`, a native audio model).
Priya's voice comes back as 24 kHz PCM audio and is played immediately.
When the customer starts speaking, Gemini sends an `interrupted` signal and the browser stops Priya's audio at once.

**2. Ephemeral tokens (API key stays on the server)**
The Gemini API key is only in `server/.env`. When the customer presses Call AI, the server creates a short-lived **ephemeral token**: one use, must start within 1 minute.
The server also locks the model, Priya's instructions (system prompt), voice, tools and transcription settings inside the token, so the token cannot be used for anything else.

**3. Function calling (slots and booking)**
The Live session has two tools:
- `check_available_slots(date)`
- `book_appointment(name, phone, vehicleType, vehicleModel, service, date, time)`

When Gemini calls a tool, the browser calls our Express API. The server checks the rules, reads or saves MongoDB, and the result goes back to Gemini. Priya then tells the customer in Hindi.

**4. Transcription**
Input and output audio transcription are turned on, so we get the text of what the customer and Priya said. It is shown live on screen and saved after the call.

**5. Call summary and lead type (Gemini text model)**
When a call ends, the transcript is sent to the server. The server asks `gemini-3.5-flash-lite` for JSON with: a 2-line English summary, lead type (`booked` / `interested` / `just asking`), and the vehicle and service mentioned.
If a booking was really saved during the call, the lead type is always set to `booked`, using the database rather than the AI's guess.

**Flow diagram:**

```mermaid
sequenceDiagram
    participant C as Customer (Browser)
    participant S as Express Server
    participant G as Gemini Live API
    participant DB as MongoDB
    participant T as Gemini Text Model

    C->>S: Press "Call AI" → GET /api/token
    S->>S: Create ephemeral token (prompt, voice, tools locked)
    S-->>C: Token
    C->>G: Connect with token, stream mic audio
    G-->>C: Priya's voice + transcript text
    G->>C: Tool call: check_available_slots / book_appointment
    C->>S: GET /api/slots or POST /api/bookings
    S->>DB: Check rules, read / save booking
    S-->>C: Result
    C->>G: Tool response
    G-->>C: Priya confirms in Hindi
    C->>S: Call ends → POST /api/calls (transcript)
    S->>T: Summarise transcript
    T-->>S: Summary + lead type (JSON)
    S->>DB: Save call log
```

## 9. Installation and Running Locally

**You need:**
- Node.js 22 or newer
- A MongoDB database (for example, a free MongoDB Atlas cluster)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com)
- Google Chrome (recommended for microphone audio)

**1. Clone the repository**

```bash
git clone https://github.com/saini16tanu/servicesaathi.git
cd servicesaathi
```

**2. Set up the environment file**

```bash
cp server/.env.example server/.env
```

Open `server/.env` and fill in your own values. Never commit this file; it is already in `.gitignore`.

| Variable | What to put |
|---|---|
| `GEMINI_API_KEY` | Your Gemini API key |
| `MONGODB_URI` | Your MongoDB connection string (the app uses the database `servicesaathi`) |
| `OWNER_EMAIL` | Email for the owner login |
| `OWNER_PASSWORD` | Password for the owner login |
| `JWT_SECRET` | A long random text, for example from `openssl rand -hex 48` |
| `TRUST_PROXY` | Leave empty locally. Set to `1` when deployed behind a hosting proxy |

**3. Start the server** (port 5001)

```bash
cd server
npm install
npm run dev
```

**4. Start the client** (in a second terminal)

```bash
cd client
npm install
npm run dev
```

**5. Open the app**

- Customer page: http://localhost:5173
- Owner login: http://localhost:5173/login

Note: the server uses port **5001** because port 5000 is used by AirPlay Receiver on macOS.

**Project structure:**

```
servicesaathi/
├── client/                 React + Vite + Tailwind frontend
│   ├── public/mic-processor.js   Microphone audio worklet
│   └── src/
│       ├── pages/          HomePage, LoginPage, Dashboard
│       ├── components/     Call panel, transcript, price list, tables...
│       ├── audio/          Microphone and speaker helpers
│       └── liveCall.js     Gemini Live call logic
├── server/                 Express backend
│   ├── data/serviceCentre.js   Prices, timings, slots
│   ├── models/             Booking and Call (Mongoose)
│   ├── receptionist.js     Priya's instructions
│   ├── tools.js            Function declarations for Gemini
│   ├── booking.js          Slot and booking rules
│   ├── summarize.js        Call summary with Gemini text model
│   ├── auth.js             Owner login (JWT)
│   └── rateLimits.js       Rate limiting
└── screenshots/
```

## 10. Live Deployment

Live app: [https://servicesaathi.tanusaini.online](https://servicesaathi.tanusaini.online)

**How it is deployed:** the whole app runs as **one web service on Render**.
In production the Express server also serves the built React app (`client/dist`), so the website and the APIs share one URL.

- Build Command: `npm run build` (installs server and client packages and builds the client)
- Start Command: `npm start` (starts the Express server, which uses Render's `PORT`)
- Environment variables: the same names as in `server/.env.example`, with `TRUST_PROXY=1`
- MongoDB Atlas must allow connections from Render (Network Access).

## 11. Future Scope

- **WhatsApp reminders** for upcoming bookings
- **Real phone number calls**, so customers can call a normal number instead of using the website
- **OTP verification** of the customer's phone number before booking
- **Multiple service centres**, each with its own data, prices and dashboard
- **Hindi + regional languages** such as Punjabi, Marathi, Tamil and Bengali
- **Analytics**: busy hours, popular services and lead trends for the owner

## 12. Author

**Tanu Saini**
GitHub: [@saini16tanu](https://github.com/saini16tanu)
