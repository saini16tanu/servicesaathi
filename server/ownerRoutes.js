// Dashboard APIs for the owner. All of them are under /api/owner
// and every request must carry a valid JWT (checked by requireOwner).

import express from 'express';
import mongoose from 'mongoose';
import Booking from './models/Booking.js';
import Call from './models/Call.js';
import { requireOwner } from './auth.js';
import { priceListFor } from './data/serviceCentre.js';
import { todayInIndia } from './dates.js';
import munshiRoutes from './munshiRoutes.js';
import { getInsights } from './insights.js';

const router = express.Router();
router.use(requireOwner); // protect every route below

// Top cards: today's bookings, upcoming bookings, total calls, conversion %.
router.get('/stats', async (req, res) => {
  const today = todayInIndia();
  const [todayBookings, upcomingBookings, totalCalls, bookedCalls] = await Promise.all([
    Booking.countDocuments({ date: today, status: { $ne: 'cancelled' } }),
    Booking.countDocuments({ date: { $gt: today }, status: 'confirmed' }), // from tomorrow onwards
    Call.countDocuments(),
    Call.countDocuments({ leadType: 'booked' }),
  ]);
  const conversion = totalCalls ? Math.round((bookedCalls / totalCalls) * 100) : 0;
  res.json({ todayBookings, upcomingBookings, totalCalls, bookedCalls, conversion });
});

// Bookings table. ?filter=today | upcoming | all
router.get('/bookings', async (req, res) => {
  const today = todayInIndia();
  const filter = req.query.filter || 'today';

  let query = {};
  let sort = { date: 1, time: 1 }; // earliest first
  if (filter === 'today') query = { date: today };
  else if (filter === 'upcoming') query = { date: { $gt: today } };
  else sort = { date: -1, time: -1 }; // "all": newest first

  const bookings = await Booking.find(query).sort(sort).limit(200);

  // Old bookings were saved without a price, so look it up from the price list.
  const rows = bookings.map((b) => ({
    ...b.toObject(),
    price: b.price ?? priceListFor(b.vehicleType).find((s) => s.name === b.service)?.price ?? null,
  }));
  res.json(rows);
});

// Change a booking's status: confirmed / completed / cancelled.
router.patch('/bookings/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid booking id' });
  }

  const booking = await Booking.findByIdAndUpdate(req.params.id, { status }, { returnDocument: 'after' });
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  res.json(booking);
});

// Recent calls (newest first), with full transcript.
router.get('/calls', async (req, res) => {
  const calls = await Call.find().sort({ createdAt: -1 }).limit(50);
  res.json(calls);
});

// Insights charts. ?days=7 or ?days=30 (anything else -> 7).
router.get('/insights', async (req, res) => {
  const days = req.query.days === '30' ? 30 : 7;
  res.json(await getInsights(days));
});

// Munshi voice assistant APIs (also protected by requireOwner above).
router.use('/munshi', munshiRoutes);

export default router;
