/**
 * Shared validation pieces (Part 2 - Role 2).
 */
const { param } = require("express-validator");

// A MongoDB ObjectId is exactly 24 hex characters.
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// Validates the :id route parameter, so a malformed id becomes a clean 400
// instead of a database cast error.
const idParamRule = [
  param("id").matches(OBJECT_ID_PATTERN).withMessage("Invalid id."),
];

module.exports = { OBJECT_ID_PATTERN, idParamRule };
