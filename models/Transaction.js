/**
 * Transaction model (Part 2 - Role 2)
 *
 * One transaction per booking (bookingId is unique). Payments are simulated:
 * "reference" is a generated confirmation code, no real gateway is involved.
 * This collection is the source of truth for a freelancer's income.
 */
const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
    gigId: { type: mongoose.Schema.Types.ObjectId, ref: "Gig", required: true },
    gigTitle: { type: String, required: true },
    clientId: { type: String, required: true, index: true },
    freelancerId: { type: String, required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, default: "ZAR" },
    status: { type: String, enum: ["completed", "refunded"], default: "completed" },
    reference: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
