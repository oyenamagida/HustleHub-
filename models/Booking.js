/**
 * Booking model (Part 2 - Role 2)
 *
 * gigTitle and priceAtBooking are snapshots taken at booking time, so a
 * booking (and the income history built from it) stays correct even if the
 * freelancer later edits the price or deletes the gig.
 */
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    gigId: { type: mongoose.Schema.Types.ObjectId, ref: "Gig", required: true },
    gigTitle: { type: String, required: true },
    clientId: { type: String, required: true, index: true },
    freelancerId: { type: String, required: true, index: true },
    priceAtBooking: { type: Number, required: true, min: 0.01 },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
    scheduledDate: { type: String, default: "" }, // "YYYY-MM-DD" chosen by the client
    clientName: { type: String, default: "" },
    freelancerName: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
