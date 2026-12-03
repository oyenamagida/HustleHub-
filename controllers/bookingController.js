/**
 * bookingController.js (Part 2 - Role 2)
 * -----------------------------------------------------------------------
 * Clients book gigs. Payment is simulated: every booking immediately creates
 * a completed transaction record linking the client and the freelancer.
 *
 * Security notes:
 *  - The price, freelancer and gig title are read from the gig in the
 *    database, never from the request body, so a client can't choose their
 *    own price or redirect the money to another freelancer.
 *  - A booking can only be viewed by the client and freelancer involved
 *    (or an admin). Anyone else gets 404, so we don't reveal that a booking
 *    with that id exists.
 *
 * Part 3 (Role 3): bookings and transactions are logged as separate events,
 * including the rare case where a transaction fails and its booking is
 * rolled back, so every simulated payment can be traced in the logs.
 * -----------------------------------------------------------------------
 */
const crypto = require("crypto");
const Gig = require("../models/Gig");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

/**
 * POST /api/bookings  (client)
 * body: { gigId, notes? }
 */
async function createBooking(req, res, next) {
  try {
    const { gigId, notes, scheduledDate } = req.body;

    const gig = await Gig.findById(gigId);
    if (!gig || !gig.isActive) {
      throw new AppError(404, "Gig not found or unavailable.");
    }

    const booking = await Booking.create({
      gigId: gig._id,
      gigTitle: gig.title,
      clientId: String(req.user.id),
      freelancerId: gig.freelancerId,
      priceAtBooking: gig.price,
      notes: notes || "",
      scheduledDate: scheduledDate || "",
      clientName: req.user.name, // from the token
      freelancerName: gig.freelancerName, // from the gig
    });

    let transaction;
    try {
      // Simulated payment, so no payment gateway, just a confirmed record
      transaction = await Transaction.create({
        bookingId: booking._id,
        gigId: gig._id,
        gigTitle: gig.title,
        clientId: String(req.user.id),
        freelancerId: gig.freelancerId,
        amount: gig.price,
        reference: "SIM-" + crypto.randomBytes(8).toString("hex").toUpperCase(),
      });

      logger.info("Transaction created", {
        transactionId: transaction._id,
        reference: transaction.reference,
        bookingId: booking._id,
        freelancerId: gig.freelancerId,
        amount: gig.price,
      });
    } catch (error) {
      // Never leave a booking without its transaction behind
      logger.error("Transaction failed, booking rolled back", {
        bookingId: booking._id,
        gigId: gig._id,
        errorMessage: error.message,
      });
      await Booking.deleteOne({ _id: booking._id });
      throw error;
    }

    logger.info("Booking created", {
      bookingId: booking._id,
      gigId: gig._id,
      clientId: String(req.user.id),
      freelancerId: gig.freelancerId,
      amount: gig.price,
    });

    return res.status(201).json({
      success: true,
      message: "Booking confirmed (simulated payment).",
      data: { booking, transaction },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/bookings/me  (client or freelancer)
 * Client -> bookings they made.  Freelancer -> bookings on their gigs.
 */
async function getMyBookings(req, res, next) {
  try {
    const filter =
      req.user.role === "client"
        ? { clientId: String(req.user.id) }
        : { freelancerId: String(req.user.id) };

    const bookings = await Booking.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: bookings });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/bookings/:id  (the client or freelancer involved, or an admin)
 */
async function getBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    const userId = String(req.user.id);

    const allowed =
      booking &&
      (req.user.role === "admin" ||
        booking.clientId === userId ||
        booking.freelancerId === userId);

    if (!allowed) {
      throw new AppError(404, "Booking not found.");
    }

    return res.status(200).json({ success: true, data: booking });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createBooking, getMyBookings, getBooking };