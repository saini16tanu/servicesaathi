// Munshi's 5 tools: they read (and for status, update) bookings and calls in MongoDB.
// Only the owner can reach these (see munshiRoutes.js, which is behind requireOwner).
// Results are plain JSON, Munshi speaks them in Hindi. It must never make up numbers.

import mongoose from 'mongoose';
import Booking from './models/Booking.js';
import Call from './models/Call.js';
import { priceListFor } from './data/serviceCentre.js';
import {
  todayInIndia, isValidDate, dayName, addDays,
  thisWeekInIndia, thisMonthInIndia, startOfDayInIndia,
} from './dates.js';

const MAX_LIST = 50; // most bookings we send back in one list
const MAX_RANGE_DAYS = 92; // longest date range for list_bookings

// Price saved with the booking, or from the price list for old bookings.
function priceOf(b) {
  return b.price ?? priceListFor(b.vehicleType).find((s) => s.name === b.service)?.price ?? 0;
}

// The fields Munshi needs about one booking.
function shortBooking(b) {
  return {
    bookingId: b.bookingId || null, // very old bookings have no code
    ...(b.bookingId ? {} : { id: b._id.toString() }), // for those, use this id to update the status
    date: b.date,
    day: dayName(b.date),
    time: b.time,
    customerName: b.name,
    phone: b.phone,
    vehicle: `${b.vehicleModel} (${b.vehicleType})`,
    service: b.service,
    price: priceOf(b),
    status: b.status,
    conditionNote: b.conditionNote || '',
    urgent: Boolean(b.urgent),
  };
}

// get_stats(period): "today" | "week" | "month"
export async function getStats({ period }) {
  let range;
  if (period === 'today') range = { from: todayInIndia(), to: todayInIndia() };
  else if (period === 'week') range = thisWeekInIndia();
  else if (period === 'month') range = thisMonthInIndia();
  else return { error: 'period must be "today", "week" or "month".' };

  // Bookings are counted by the day the vehicle comes in (booking date).
  const bookings = await Booking.find({ date: { $gte: range.from, $lte: range.to } });
  const active = bookings.filter((b) => b.status !== 'cancelled');
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const completed = bookings.filter((b) => b.status === 'completed');

  // Most booked service (cancelled bookings not counted).
  const serviceCount = {};
  for (const b of active) serviceCount[b.service] = (serviceCount[b.service] || 0) + 1;
  const top = Object.entries(serviceCount).sort((a, b) => b[1] - a[1])[0];

  // Calls are counted by the time the call happened (India dates).
  const callTime = { $gte: startOfDayInIndia(range.from), $lt: startOfDayInIndia(addDays(range.to, 1)) };
  const [calls, bookedCalls] = await Promise.all([
    Call.countDocuments({ createdAt: callTime }),
    Call.countDocuments({ createdAt: callTime, leadType: 'booked' }),
  ]);

  return {
    period,
    fromDate: range.from,
    toDate: range.to,
    bookings: active.length, // confirmed + completed
    confirmedBookings: confirmed.length,
    completedBookings: completed.length,
    cancelledBookings: bookings.length - active.length,
    urgentBookings: active.filter((b) => b.urgent).length,
    specialConditionBookings: active.filter((b) => b.service === 'Special Condition Check' || b.conditionNote).length,
    calls,
    bookedCalls,
    conversionPercent: calls ? Math.round((bookedCalls / calls) * 100) : 0,
    mostBookedService: top ? { service: top[0], bookings: top[1] } : null,
    expectedEarningsRupees: confirmed.reduce((sum, b) => sum + priceOf(b), 0), // confirmed only
    completedEarningsRupees: completed.reduce((sum, b) => sum + priceOf(b), 0),
  };
}

// list_bookings(fromDate, toDate, status optional)
export async function listBookings({ fromDate, toDate, status }) {
  if (!isValidDate(fromDate || '') || !isValidDate(toDate || '')) {
    return { error: 'fromDate and toDate must be dates in YYYY-MM-DD format.' };
  }
  if (fromDate > toDate) return { error: 'fromDate must be before toDate.' };
  if (addDays(fromDate, MAX_RANGE_DAYS) < toDate) return { error: `Date range can be at most ${MAX_RANGE_DAYS} days.` };

  const query = { date: { $gte: fromDate, $lte: toDate } };
  if (status) {
    if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
      return { error: 'status must be confirmed, completed or cancelled.' };
    }
    query.status = status;
  }

  const total = await Booking.countDocuments(query);
  const bookings = await Booking.find(query).sort({ date: 1, time: 1 }).limit(MAX_LIST);
  return {
    fromDate,
    toDate,
    status: status || 'all',
    total,
    showing: bookings.length, // less than total if there are more than 50
    bookings: bookings.map(shortBooking),
  };
}

// Make "ss 1042", "SS1042", "ss-1042" all look like "SS-1042".
function asBookingCode(text) {
  const match = text.match(/^ss[\s-]*(\d{4,5})$/i);
  return match ? `SS-${match[1]}` : null;
}

// Escape characters like "." or "(" so a name is searched as plain text.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// find_booking(query): Booking ID, phone number or customer name.
export async function findBooking({ query }) {
  const text = String(query || '').trim();
  if (!text) return { error: 'Please give a name, phone number or Booking ID.' };

  const code = asBookingCode(text);
  const digits = text.replace(/\D/g, '');
  let filter;

  if (code) {
    filter = { bookingId: code };
  } else if (/^[\d\s+-]+$/.test(text) && digits.length >= 4) {
    // Only digits: part of a phone number, or a Booking ID said without "SS".
    let phone = digits;
    if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
    const or = [{ phone: { $regex: escapeRegex(phone) } }];
    if (digits.length <= 5) or.push({ bookingId: `SS-${digits}` });
    filter = { $or: or };
  } else {
    filter = { name: { $regex: escapeRegex(text), $options: 'i' } };
  }

  const bookings = await Booking.find(filter).sort({ date: -1, time: -1 }).limit(10);
  if (bookings.length === 0) return { found: false, message: `No booking found for "${text}".` };
  return { found: true, count: bookings.length, bookings: bookings.map(shortBooking) };
}

// update_booking_status(bookingId, newStatus): only "completed" or "cancelled".
export async function updateBookingStatus({ bookingId, newStatus }) {
  if (!['completed', 'cancelled'].includes(newStatus)) {
    return { success: false, error: 'newStatus must be "completed" or "cancelled".' };
  }

  // Normally the code like "SS-1042". Very old bookings can only be found by their database id.
  const text = String(bookingId || '').trim();
  const code = asBookingCode(text) || (/^\d{4,5}$/.test(text) ? `SS-${text}` : null);
  let booking = null;
  if (code) booking = await Booking.findOne({ bookingId: code });
  else if (mongoose.isValidObjectId(text)) booking = await Booking.findById(text);
  if (!booking) return { success: false, error: `No booking found with ID "${text}".` };

  if (booking.status === newStatus) {
    return { success: false, error: `This booking is already ${newStatus}.`, booking: shortBooking(booking) };
  }

  const previousStatus = booking.status;
  booking.status = newStatus;
  await booking.save();
  return { success: true, previousStatus, booking: shortBooking(booking) };
}

// recent_calls(limit): short summaries of the latest customer calls.
export async function recentCalls({ limit }) {
  const count = Math.min(Math.max(Number(limit) || 5, 1), 10); // between 1 and 10
  const calls = await Call.find().sort({ createdAt: -1 }).limit(count);
  return {
    count: calls.length,
    calls: calls.map((c) => ({
      when: c.createdAt.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
      }),
      summary: c.summary,
      leadType: c.leadType,
      vehicle: c.vehicle || '',
      service: c.service || '',
      durationSeconds: c.durationSeconds,
    })),
  };
}

// Tool name (as Gemini calls it) -> function.
export const munshiToolFunctions = {
  get_stats: getStats,
  list_bookings: listBookings,
  find_booking: findBooking,
  update_booking_status: updateBookingStatus,
  recent_calls: recentCalls,
};
