// Numbers for the "Insights" section of the owner dashboard.
// Period = last 7 or 30 days including today, in India time (Asia/Kolkata).
// A booking counts on the day it was MADE (createdAt), a call on the day it happened.
// Cancelled bookings are never counted, not in charts and not in earnings.

import Booking from './models/Booking.js';
import Call from './models/Call.js';
import { priceListFor } from './data/serviceCentre.js';
import { todayInIndia, addDays, startOfDayInIndia } from './dates.js';

// India date ("2026-12-16") and hour (0-23) of a real time.
function indiaDate(time) {
  return time.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}
function indiaHour(time) {
  return Number(time.toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false })) % 24;
}

// Price saved with the booking, or from the price list for old bookings.
function priceOf(b) {
  return b.price ?? priceListFor(b.vehicleType).find((s) => s.name === b.service)?.price ?? 0;
}

export async function getInsights(days) {
  const today = todayInIndia();
  const fromDate = addDays(today, -(days - 1));
  const since = startOfDayInIndia(fromDate); // midnight in India on the first day

  const [bookings, calls] = await Promise.all([
    Booking.find({ createdAt: { $gte: since }, status: { $ne: 'cancelled' } }),
    Call.find({ createdAt: { $gte: since } }, { createdAt: 1, leadType: 1 }),
  ]);

  // 1. Bookings per day: one entry for every day, also days with 0 bookings.
  const perDay = {};
  for (let i = 0; i < days; i++) perDay[addDays(fromDate, i)] = 0;
  for (const b of bookings) {
    const day = indiaDate(b.createdAt);
    if (day in perDay) perDay[day] += 1;
  }
  const bookingsPerDay = Object.entries(perDay).map(([date, count]) => ({ date, count }));

  // 2. Calls by hour of the day (0 to 23).
  const callsByHour = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  for (const c of calls) callsByHour[indiaHour(c.createdAt)].count += 1;

  // 3. Top 5 most booked services.
  const serviceCount = {};
  for (const b of bookings) serviceCount[b.service] = (serviceCount[b.service] || 0) + 1;
  const topServices = Object.entries(serviceCount)
    .map(([service, count]) => ({ service, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // 4. Call results.
  const callResults = ['booked', 'interested', 'just asking'].map((result) => ({
    result,
    count: calls.filter((c) => c.leadType === result).length,
  }));

  // 5. Number tiles.
  const sum = (list) => list.reduce((total, b) => total + priceOf(b), 0);
  return {
    days,
    fromDate,
    toDate: today,
    totalBookings: bookings.length,
    totalCalls: calls.length,
    bookingsPerDay,
    callsByHour,
    topServices,
    callResults,
    completedEarnings: sum(bookings.filter((b) => b.status === 'completed')),
    expectedEarnings: sum(bookings.filter((b) => b.status === 'confirmed')),
    urgentBookings: bookings.filter((b) => b.urgent).length,
  };
}
