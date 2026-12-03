/**
 * Booking input validation (Part 2 - Role 2).
 *
 * Note what is NOT accepted from the client: price, freelancer and status.
 * Those are always read from the gig on the server, so they can't be tampered with.
 */
const { body } = require("express-validator");
const { OBJECT_ID_PATTERN } = require("./commonValidators");

const NOTES_PATTERN = /^[^<>]{0,500}$/;

const createBookingRules = [
  body("gigId")
    .exists({ checkNull: true }).withMessage("gigId is required.").bail()
    .isString().withMessage("gigId must be text.").bail()
    .matches(OBJECT_ID_PATTERN).withMessage("gigId is not a valid id."),


// Optional "YYYY-MM-DD", from today up to a year ahead.
  body("scheduledDate")
    .optional()
    .isString().withMessage("scheduledDate must be text.").bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("scheduledDate must be YYYY-MM-DD.").bail()
    .isISO8601({ strict: true }).withMessage("scheduledDate is not a real date.").bail()
    .custom((value) => {
      const today = new Date().toISOString().slice(0, 10);
      const maxDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      return value >= today && value <= maxDate;
    })
    .withMessage("scheduledDate must be from today up to one year ahead."),

  body("notes")
    .optional()
    .isString().withMessage("Notes must be text.").bail()
    .trim()
    .matches(NOTES_PATTERN)
    .withMessage("Notes must be at most 500 characters and cannot contain < or >."),
];

module.exports = { createBookingRules };
