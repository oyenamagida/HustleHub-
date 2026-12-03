/**
 * Gig model (Part 2 - Role 2)
 *
 * freelancerId is stored as a String on purpose. Users still live in the Part 1
 * in-memory store (numeric ids); String(id) works for that today and for
 * MongoDB ObjectIds later, so this model never needs to change when the user
 * store moves to the database.
 */
const mongoose = require("mongoose");
const CATEGORIES = require("../utils/gigCategories");

const gigSchema = new mongoose.Schema(
  {
    freelancerId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    price: { type: Number, required: true, min: 0.01, max: 1000000 },
    category: { type: String, enum: CATEGORIES, default: "other", index: true },

    // The name is a snapshot taken from the verified token when the gig is created.
    freelancerName: { type: String, trim: true, maxlength: 50, default: "" },
    deliveryDays: { type: Number, min: 1, max: 90, default: 7 },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Gig", gigSchema);
