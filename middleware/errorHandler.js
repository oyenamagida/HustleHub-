/**
 * Centralised error handling (Role 3).
 *
 * this cover the assignment equirement "Error responses must be controlled and must not expose
 * internal system details such as stack traces, file paths, or
 * configuration values"
 *
 * how:
 * will log the whole error (stack included) to the server console, where only the operator will see it.
 * Send the user a minimal JSON body. Expected errors send their own
 *   safe message; anything unexpected will made into a generic 500.
 * For logging we'll attach a short reference id to both, so a user can quote it in a
 *    support request and the developer can find the matching log line
 *    without the user ever seeing internals.
 */

const crypto = require("crypto");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

/**
 * handles 404s, when no route is found
 * sends it to the error handler
 */
function notFoundHandler(req, res, next) {
  next(new AppError(404, "Route not found."));
}

/**
 * the error handler
 * Express identifies this as an error handler because of its four parameters,
 * so we need the "next" even if it isnt used. The "_" prefix tells ESLint that
 * it is unused on purpose.
 */
function errorHandler(err, req, res, _next) {
  const reference = crypto.randomBytes(6).toString("hex");

  //Our internal logging (never sent to the user)
  console.error(
    `[error] ref=${reference} ${req.method} ${req.originalUrl} :: ${err.name}: ${err.message}`
  );
  if (!err.isOperational) {
    console.error(err.stack);
  }

   logger.error("Request error", {
    reference,
    method: req.method,
    url: req.originalUrl,
    name: err.name,
    errorMessage: err.message,
    stack: !err.isOperational ? err.stack : undefined,
  });

  // where we determine what the user sees
  let statusCode = 500;
  let message = "An internal server error occurred. Please try again later.";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.type === "entity.parse.failed") {
    // if there's a Malformed JSON body from express.json(). We replaced the default message to control what the user can see
    statusCode = 400;
    message = "Request body is not valid JSON.";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large.";
  }

  res.status(statusCode).json({
    success: false,
    message,
    reference,
  });
}

module.exports = { notFoundHandler, errorHandler };