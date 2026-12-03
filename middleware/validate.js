/**
 * converts express-validator's collected results into a 400 response (Role 3).
 *
 * express-validator only records the problems onto the request, it doesnt
 * stop it. This middleware runs after the rule chain does and blocks the
 * request before it ever reaches our controller
 * Basically this rejects requests that failed validation
 */

const { validationResult } = require("express-validator");

function validate(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }
  // we show the field name and our own safe message only. We don't want too repeat the submitted value back, showing raw input is how a validation
  // error becomes a XSS possibility.
  const errors = result.array().map((error) => ({
    field: error.path,
    message: error.msg,
  }));

  return res.status(400).json({
    success: false,
    message: "Validation failed.",
    errors,
  });
}

module.exports = validate;
