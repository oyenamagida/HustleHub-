/**
 * Request rate limiting (Role 3)
 *
 *Rate limiting will help protect our passwords by limiting password guesses
  */
const rateLimit = require("express-rate-limit");

//Our limit is going to be 10 attempts per IP address every 15 minutes 
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,

  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts from this address. Please try again later.",
  },
});


// this will be a broader limit for to the whole API 
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests.",
  },
});

// Booking creates real records (a booking + a transaction) and the brief
// specifically calls out booking as a sensitive endpoint, not just login.
// Looser than authLimiter (a genuine client might book several gigs in one
// session) but still bounded, so a script can't mass-create fake bookings
// and transactions against someone's gigs.
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many booking attempts from this address. Please try again later.",
  },
});

module.exports = { authLimiter, globalLimiter, bookingLimiter };