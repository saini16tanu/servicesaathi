// Booking rules: which slots are free, and saving a new booking.
// Messages are in English because they go to Gemini, and Priya explains them in Hindi.

import crypto from 'node:crypto';
import Booking from './models/Booking.js';
import { centre, allSlots, priceListFor } from './data/serviceCentre.js';
import { todayInIndia, hourNowInIndia, isValidDate, dayName, addDays } from './dates.js';

const MAX_DAYS_AHEAD = 30; // customers can book up to 30 days in advance

// Limits per phone number, so one person cannot block many slots.
// Customers do not log in, so anyone can call and give any number.
// In a real product we would also verify the phone number with an OTP (SMS code) before booking.
const MAX_BOOKINGS_PER_DAY = 1;
const MAX_UPCOMING_BOOKINGS = 3;

// Returns an error message if we cannot book on this date, otherwise null.
function checkDate(date) {
  if (!isValidDate(date)) return 'Invalid date. Use YYYY-MM-DD format.';
  const today = todayInIndia();
  if (date < today) return 'This date is in the past.';
  if (date > addDays(today, MAX_DAYS_AHEAD)) return `Bookings are open only for the next ${MAX_DAYS_AHEAD} days.`;
  if (dayName(date) === centre.closedDay) return `The service centre is closed on ${centre.closedDay}.`;
  return null;
}

// Slot is already over if the date is today and its hour has started.
function isPastSlot(date, time) {
  return date === todayInIndia() && Number(time.slice(0, 2)) <= hourNowInIndia();
}

// Tool 1: check_available_slots(date)
export async function getAvailableSlots(date) {
  const error = checkDate(date);
  if (error) return { date, available: false, reason: error };

  // Count bookings in each slot of that day (cancelled ones free the place).
  const bookings = await Booking.find({ date, status: { $ne: 'cancelled' } });
  const count = {};
  for (const b of bookings) count[b.time] = (count[b.time] || 0) + 1;

  const freeSlots = allSlots.filter(
    (time) => (count[time] || 0) < centre.maxVehiclesPerSlot && !isPastSlot(date, time)
  );

  if (freeSlots.length === 0) {
    // Either today's time is over, or every slot already has 2 vehicles.
    const todayOver = allSlots.every((time) => isPastSlot(date, time));
    const reason = todayOver ? 'No more slots left today. Please choose another day.' : 'All slots are full on this day.';
    return { date, day: dayName(date), available: false, reason };
  }
  return { date, day: dayName(date), available: true, freeSlots };
}

// Generates a short unique ticket code like "SS-1042".
async function generateBookingId() {
  for (let i = 0; i < 10; i++) {
    const code = `SS-${crypto.randomInt(1000, 10000)}`;
    if (!(await Booking.exists({ bookingId: code }))) return code;
  }
  return `SS-${crypto.randomInt(10000, 100000)}`;
}

// Tool 2: book_appointment(...)
export async function createBooking(input) {
  const { name, vehicleModel, service, date, time } = input;
  const vehicleType = String(input.vehicleType || '').toLowerCase();
  const conditionNote = String(input.conditionNote || '').trim().slice(0, 200);
  const urgent = Boolean(input.urgent);

  // Keep only digits, then remove +91 or a leading 0.
  let phone = String(input.phone || '').replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
  if (phone.length === 11 && phone.startsWith('0')) phone = phone.slice(1);

  // Check every field one by one.
  if (!name?.trim()) return fail('Customer name is missing.');
  if (!/^[6-9]\d{9}$/.test(phone)) return fail('Phone number must be a valid 10-digit Indian mobile number.');
  if (!['bike', 'scooter', 'car'].includes(vehicleType)) return fail('Vehicle type must be bike, scooter or car.');
  if (!vehicleModel?.trim()) return fail('Vehicle model is missing.');

  const serviceInfo = priceListFor(vehicleType).find((s) => s.name === service);
  if (!serviceInfo) return fail(`"${service}" is not available for ${vehicleType}.`);

  const dateError = checkDate(date);
  if (dateError) return fail(dateError);

  if (!allSlots.includes(time)) {
    return fail(`Invalid time. Slots are every hour from ${allSlots[0]} to ${allSlots.at(-1)}.`);
  }
  if (isPastSlot(date, time)) return fail('This time slot has already passed today.');

  // Phone number limits (cancelled bookings do not count).
  const sameDay = await Booking.countDocuments({ phone, date, status: { $ne: 'cancelled' } });
  if (sameDay >= MAX_BOOKINGS_PER_DAY) {
    return fail(`LIMIT: This phone number already has a booking on ${date}. Only ${MAX_BOOKINGS_PER_DAY} booking per number per day is allowed.`);
  }
  const upcoming = await Booking.countDocuments({ phone, date: { $gte: todayInIndia() }, status: 'confirmed' });
  if (upcoming >= MAX_UPCOMING_BOOKINGS) {
    return fail(`LIMIT: This phone number already has ${MAX_UPCOMING_BOOKINGS} upcoming bookings, which is the maximum. A new booking can be made after one is completed or cancelled.`);
  }

  // Is the slot full?
  const alreadyBooked = await Booking.countDocuments({ date, time, status: { $ne: 'cancelled' } });
  if (alreadyBooked >= centre.maxVehiclesPerSlot) {
    return fail('This slot is full. Please check other available slots.');
  }

  // All good, save it.
  const bookingId = await generateBookingId();
  const booking = await Booking.create({
    bookingId,
    name: name.trim(),
    phone,
    vehicleType,
    vehicleModel: vehicleModel.trim(),
    service,
    price: serviceInfo.price,
    date,
    time,
    status: 'confirmed',
    conditionNote,
    urgent,
  });

  return {
    success: true,
    booking: {
      id: booking._id.toString(),
      bookingId: booking.bookingId,
      name: booking.name,
      phone: booking.phone,
      vehicleType: booking.vehicleType,
      vehicleModel: booking.vehicleModel,
      service: booking.service,
      price: booking.price,
      date: booking.date,
      day: dayName(booking.date),
      time: booking.time,
      status: booking.status,
      conditionNote: booking.conditionNote,
      urgent: booking.urgent,
    },
  };
}

function fail(error) {
  return { success: false, error };
}
