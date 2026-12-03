/**
 * for our JSON Web Token (jwt) generation and verification (Role 3).
 *
 * we're keeping the token logic in one module
 */

const jwt = require("jsonwebtoken");
const config = require("../config/env");

/**
 * Generating a signed JWT for an authenticated user
 *
 *Some security notes we made:
 *The payload carries only the user id and role. It never carries the
 *    password hash, email or any other sensitive fields, because a JWT is not encrypted, meaning anyone with it can read it
 * `expiresIn` makes it so that if the token is stolen, it'll expire
 * Part 3: `tv` is the user's tokenVersion. protect() rejects the token once
 *    the user logs out and that number goes up (see models/userModel.js)
 *
 * @param {{ id: number, role: string, tokenVersion?: number }} user
 * @returns {string} signed JWT
 */
function generateToken(user) {
  const payload = {
    id: user.id,
    role: user.role,
    tv: user.tokenVersion || 0,
  };

  return jwt.sign(payload, config.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: config.JWT_EXPIRES_IN,
    issuer: config.JWT_ISSUER,
    audience: config.JWT_AUDIENCE,
    subject: String(user.id),
  });
}

/**
 * Verifying a JWT and returning its decoded payload
 *
 * `algorithms` is important, Without it, a
 * library can be tricked into accepting an
 * unsigned token
 * will throw on: bad signature, expired, wrong issuer/audience
 *
 * @param {string} token
 * @returns {object} decoded payload
 */
function verifyToken(token) {
  return jwt.verify(token, config.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: config.JWT_ISSUER,
    audience: config.JWT_AUDIENCE,
  });
}

module.exports = { generateToken, verifyToken };