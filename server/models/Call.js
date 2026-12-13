// Shape of one call log saved in MongoDB (collection: "calls").
import mongoose from 'mongoose';

const callSchema = new mongoose.Schema(
  {
    // Who said what, in order: [{ speaker: "customer" | "priya", text: "..." }]
    transcript: [
      {
        _id: false,
        speaker: { type: String, enum: ['customer', 'priya'] },
        text: String,
      },
    ],
    summary: String, // 2-line English summary made by Gemini
    leadType: { type: String, enum: ['booked', 'interested', 'just asking'] },
    vehicle: String, // e.g. "Hero Splendor (bike)", empty if not mentioned
    service: String, // e.g. "General Service", empty if not mentioned
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    durationSeconds: Number,
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'calls',
  }
);

export default mongoose.model('Call', callSchema);
