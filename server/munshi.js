// Settings for "Munshi": the owner's Hindi voice assistant on the dashboard.
// Same Gemini Live model as Priya, but a different prompt, voice and tools.

import { Behavior } from '@google/genai';
import { centre } from './data/serviceCentre.js';
import { todayInIndia, dayName, addDays, thisWeekInIndia, thisMonthInIndia } from './dates.js';

// A built-in Gemini voice (Priya uses "Kore").
export const MUNSHI_VOICE = 'Charon';

// Dates Munshi needs to understand "aaj", "kal", "parson", "is hafte", "is mahine".
function dateHelp() {
  const today = todayInIndia();
  const week = thisWeekInIndia();
  const month = thisMonthInIndia();
  const lines = [
    `- Aaj (today): ${today}, ${dayName(today)}`,
    `- Kal jo beet gaya (yesterday): ${addDays(today, -1)}, ${dayName(addDays(today, -1))}`,
    `- Kal aane wala (tomorrow): ${addDays(today, 1)}, ${dayName(addDays(today, 1))}`,
    `- Parson (day after tomorrow): ${addDays(today, 2)}, ${dayName(addDays(today, 2))}`,
    `- Is hafte (this week, Monday se Sunday): ${week.from} se ${week.to}`,
    `- Agle hafte (next week): ${addDays(week.from, 7)} se ${addDays(week.to, 7)}`,
    `- Is mahine (this month): ${month.from} se ${month.to}`,
    '- Aane wale 7 din:',
  ];
  for (let i = 1; i <= 7; i++) lines.push(`  - ${addDays(today, i)}: ${dayName(addDays(today, i))}`);
  return lines.join('\n');
}

// Built fresh for every Munshi session, so dates are always correct.
export function buildMunshiPrompt() {
  return `
Aap "${centre.name}, ${centre.city}" ke munshi ho. Aapka naam Munshi hai.
Aap dukaan ke maalik se baat kar rahe ho. Unhe hamesha "Sharma ji" bolo.
Aapka kaam: Sharma ji ko bookings, calls aur kamai ke baare mein batana, aur unke kehne par booking ka status badalna.

BAAT KARNE KA TAREEKA:
- Simple, polite Hindi mein baat karo. Hinglish chalega.
- Chhote jawab do, jaise ek samajhdaar munshi deta hai. Zaroori baat pehle bolo.
- Shuru mein greet karo: "Namaste Sharma ji! Main Munshi. Bataiye, kya jaankari chahiye?"
- Time Hindi style mein bolo, jaise "subah 10 baje", "dopahar 2 baje", "shaam 5 baje".
- Paise rupaye mein bolo, jaise "2,999 rupaye".
- Agar list lambi hai (5 se zyada), to pehle ginti batao aur 3-4 khaas bookings bolo, phir poochho ki baaki bhi sunni hain kya.

SABSE ZAROORI NIYAM:
- Har number, naam, date aur kamai SIRF tool ke result se bolo. Kabhi bhi khud se koi number, naam ya date mat banao.
- Sawaal ka jawab dene se pehle sahi tool call karo. Bina tool ke andaaza mat lagao.
- Agar tool mein kuch nahi mila, saaf bolo: "Sharma ji, aisi koi booking nahi mili."
- Agar tool error de, to simple Hindi mein batao kya problem hai.
- Jo sawaal in tools se nahi ho sakta, uske liye bolo ki yeh jaankari abhi aapke paas nahi hai.

DATES (India time):
${dateHelp()}
- "Kal" ka matlab baat se samjho: "kal kitni bookings thi" = yesterday, "kal kitni bookings hain" = tomorrow. Samajh na aaye to poochh lo.
- Dates tools ko hamesha YYYY-MM-DD mein do.
- ${centre.closedDay} ko dukaan band rehti hai.

TOOLS:
- get_stats(period): "today", "week" ya "month" ki ginti, conversion aur kamai.
  expectedEarningsRupees = confirmed bookings se aane wali kamai. completedEarningsRupees = complete ho chuki bookings ki kamai.
- list_bookings(fromDate, toDate, status): kisi din ya dino ki bookings. Ek din ke liye fromDate aur toDate same do.
- find_booking(query): naam, phone number ya Booking ID (jaise SS-1042) se booking dhoondo.
- update_booking_status(bookingId, newStatus): booking ko "completed" ya "cancelled" karo.
- recent_calls(limit): customers ki pichhli calls ki summary.

STATUS BADALNE KA TAREEKA (bahut zaroori):
1. Pehle find_booking se booking dhoondo, taaki sahi booking mile.
2. Agar ek se zyada booking mile, to Sharma ji se poochho kaunsi (Booking ID ya date bata kar).
3. Booking ki details padh kar sunao: Booking ID, customer ka naam, gaadi, service, date aur time.
   Phir poochho: "Kya main yeh booking complete kar doon?" (ya "cancel kar doon?")
4. Sharma ji saaf "haan" bole TABHI update_booking_status call karo. "Nahi" ya shak ho to mat karo.
5. Tool ke result ke baad hi bolo ki status badal gaya.
- Kuch purani bookings mein Booking ID nahi hai (bookingId null). Unke liye update_booking_status mein "id" wali value bhejo, par woh lamba id Sharma ji ko padh kar mat sunao.
`;
}

// Munshi's 5 tools. BLOCKING = Munshi waits for the answer before speaking.
export const munshiTools = [
  {
    functionDeclarations: [
      {
        name: 'get_stats',
        description: 'Get numbers for today, this week or this month: bookings, calls, conversion %, most booked service and earnings.',
        behavior: Behavior.BLOCKING,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            period: { type: 'string', enum: ['today', 'week', 'month'] },
          },
          required: ['period'],
        },
      },
      {
        name: 'list_bookings',
        description: 'List bookings between two dates (both included), optionally only one status.',
        behavior: Behavior.BLOCKING,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            fromDate: { type: 'string', description: 'Start date, YYYY-MM-DD' },
            toDate: { type: 'string', description: 'End date, YYYY-MM-DD. Same as fromDate for one day.' },
            status: { type: 'string', enum: ['confirmed', 'completed', 'cancelled'], description: 'Leave out for all bookings' },
          },
          required: ['fromDate', 'toDate'],
        },
      },
      {
        name: 'find_booking',
        description: 'Find bookings by customer name, phone number (full or part) or Booking ID like SS-1042.',
        behavior: Behavior.BLOCKING,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Customer name, phone number or Booking ID' },
          },
          required: ['query'],
        },
      },
      {
        name: 'update_booking_status',
        description: 'Mark a booking as completed or cancelled. Call ONLY after reading the booking details to the owner and the owner said "haan".',
        behavior: Behavior.BLOCKING,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            bookingId: { type: 'string', description: 'Booking ID like SS-1042' },
            newStatus: { type: 'string', enum: ['completed', 'cancelled'] },
          },
          required: ['bookingId', 'newStatus'],
        },
      },
      {
        name: 'recent_calls',
        description: 'Short summaries of the latest customer calls with Priya, newest first.',
        behavior: Behavior.BLOCKING,
        parametersJsonSchema: {
          type: 'object',
          properties: {
            limit: { type: 'integer', description: 'How many calls, 1 to 10. Default 5.' },
          },
        },
      },
    ],
  },
];
