/**
 * utils/logger.js
 * Centralised application logger.
 *
 * Separate from errorHandler.js's console reference-id logging: this is a
 * structured, persistent log of security-relevant events.
 *
 * Three transports:
 *  - Console: same as before, readable output while developing.
 *  - File: logs/app.log, a local persistent copy. Skipped (with a warning)
 *    when logs/ can't be written, e.g. inside the Docker container.
 *  - Logtail (Better Stack): cloud-hosted copy, only added if a source
 *    token is configured, so the app still runs fine for teammates who
 *    haven't set up their own Logtail account.
 */
const winston = require("winston");
const fs = require("fs");
const path = require("path");
const config = require("../config/env");

const LOG_DIR = path.join(__dirname, "..", "logs");

const transports = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    ),
  }),
];

// The file copy is only added if logs/ can be created and written to.
// Inside the Docker image the API runs as the non-root "node" user, which
// is not allowed to create folders in /app. There the logs still go to the
// console (Docker collects these) and to Better Stack, and the API starts
// normally instead of crashing.
try {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  fs.accessSync(LOG_DIR, fs.constants.W_OK);
  transports.push(
    new winston.transports.File({ filename: path.join(LOG_DIR, "app.log") })
  );
} catch (error) {
  console.warn(
    `[logger] WARNING: cannot write to the logs folder (${error.code}), ` +
      "file logging is disabled. Console and cloud logging still work."
  );
}

if (config.LOGTAIL_SOURCE_TOKEN) {
  const { Logtail } = require("@logtail/node");
  const { LogtailTransport } = require("@logtail/winston");

  const logtail = new Logtail(config.LOGTAIL_SOURCE_TOKEN, {
    endpoint: config.LOGTAIL_INGESTING_HOST,
  });

  transports.push(new LogtailTransport(logtail));
} else {
  console.warn(
    "[logger] WARNING: LOGTAIL_SOURCE_TOKEN not set, cloud logging is disabled."
  );
}

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports,
});

module.exports = logger;