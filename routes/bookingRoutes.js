/**
 * bookingRoutes.js (Part 2 - Role 2)
 *
 * TODO (Role 3): add a booking rate limiter to POST / (the brief asks for rate
 * limiting on authentication AND booking). e.g. export a bookingLimiter from
 * middleware/rateLimiter.js and place it before createBookingRules below.
 */
const express = require("express");
const router = express.Router();

const booking = require("../controllers/bookingController");
const { protect, authorise } = require("../middleware/authMiddleware");
const { bookingLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");
const { idParamRule } = require("../middleware/validators/commonValidators");
const { createBookingRules } = require("../middleware/validators/bookingValidators");

router.use(protect);

// @route   POST /api/bookings
// @desc    Book a gig (simulated payment) and record the transaction
// @access  Client
router.post("/", authorise("client"), bookingLimiter, createBookingRules, validate, booking.createBooking);
// @route   GET /api/bookings/me
// @access  Client (their bookings) or Freelancer (bookings on their gigs)
router.get("/me", authorise("client", "freelancer"), booking.getMyBookings);

// @route   GET /api/bookings/:id
// @access  The client or freelancer involved, or an admin
router.get("/:id", idParamRule, validate, booking.getBooking);

module.exports = router;
