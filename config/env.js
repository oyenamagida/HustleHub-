/**
 * this is the centralised environment configuration (Role 3 - Security Hardening)
 *
 * whta this file does in a nutshell
 *- our "Secrets" (like the JWT signing key) must never be hard-coded in the
 *    source control, they are read from environment variables instead
 *- we validate configuration at startup so that the app fails first with a
 *    clear message, instead of running with problems
 */


require("dotenv").config();

const crypto = require("crypto");

const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";

/**
 * when in production, a missing secret is will be a fatal error. We basically refuse to start
 *    rather than falling back to the default, because a guessable
 *    secret allows an attacker to make valid tokens for any user.
 *while we are developing we create a random secret in memory so that the API is
 *    still runnable straight after `git clone` without a .env file. So after every restarr, we will need to create a new one
 */
function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (secret && secret.length >= 32) {
    return secret;
  }

  if (isProduction) {
    console.error(
      "FATAL: JWT_SECRET is missing or shorter than 32 characters. " +
        "Refusing to start in production."
    );
    process.exit(1);
  }

  const generated = crypto.randomBytes(48).toString("hex");
  console.warn(
    "[config] WARNING: JWT_SECRET not set (or too short). A temporary " +
      "random secret has been generated for this run only.\n" +
      "         Tokens will be invalidated on restart. Create a .env file " +
      "(see .env.example) for stable and continous local development."
  );
  return generated;
}

/**
 * Part 2 (Role 2): MongoDB connection string for gigs, bookings and transactions.
 * In production it must be provided (e.g. an Atlas URI kept in the host's
 * environment settings, never committed). While developing we fall back to a
 * local MongoDB so the API is still runnable straight away.
 */
function resolveMongoUri() {
  const uri = process.env.MONGO_URI;
  if (uri) {
    return uri;
  }

  if (isProduction) {
    console.error("FATAL: MONGO_URI is not set. Refusing to start in production.");
    process.exit(1);
  }

  return "mongodb://127.0.0.1:27017/hustlehub";
}

const config = {
  NODE_ENV,
  isProduction,
  PORT: Number(process.env.PORT) || 5000,

  //JWT secrets
  JWT_SECRET: resolveJwtSecret(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1h",
  JWT_ISSUER: process.env.JWT_ISSUER || "hustlehub-plus-api",
  JWT_AUDIENCE: process.env.JWT_AUDIENCE || "hustlehub-plus-client",

  //our Password hashing
  // doing 12 rounds which should be strong enough
  // and fast enough where its usable.
  BCRYPT_SALT_ROUNDS: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,

  //Database (Part 2)
  MONGO_URI: resolveMongoUri(),

  //HTTPS
  SSL_KEY_PATH: process.env.SSL_KEY_PATH || "ssl/key.pem",
  SSL_CERT_PATH: process.env.SSL_CERT_PATH || "ssl/cert.pem",

  //Cloud logging (Part 3 - Role 3). Optional: if not set, the logger just
  //falls back to console + file only, so teammates without a Logtail
  //account can still run the app locally without crashing.
  LOGTAIL_SOURCE_TOKEN: process.env.LOGTAIL_SOURCE_TOKEN || null,
  LOGTAIL_INGESTING_HOST: process.env.LOGTAIL_INGESTING_HOST || null,
};

module.exports = config;