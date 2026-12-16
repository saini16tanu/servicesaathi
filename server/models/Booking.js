// Shape of one booking saved in MongoDB (collection: "bookings").
import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, sparse: true }, // short ticket code e.g. "SS-1042"
    name: { type: String, required: true },
    phone: { type: String, required: true }, // 10-digit mobile number
    vehicleType: { type: String, enum: ['bike', 'scooter', 'car'], required: true },
    vehicleModel: { type: String, required: true }, // e.g. "Hero Splendor", "Maruti Swift"
    service: { type: String, required: true },
    price: Number, // price in rupees at the time of booking
    date: { type: String, required: true }, // "YYYY-MM-DD", kept as text to avoid timezone mix-ups
    time: { type: String, required: true }, // slot start time, e.g. "10:00"
    status: { type: String, default: 'confirmed' },
    conditionNote: { type: String, default: '' }, // short note for special vehicle problems
    urgent: { type: Boolean, default: false }, // true for unsafe/serious problems
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // adds createdAt automatically
    collection: 'bookings',
  }
);

export default mongoose.model('Booking', bookingSchema);
