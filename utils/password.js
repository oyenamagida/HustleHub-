/**
 * this is for our password hashing and verification (Role 3)
 *
 * becuase our assignment states: "Under no circumstances may plain-text passwords
 * be retained" so..., every write path goes through hashPassword() and every
 * read goes through comparePassword()... the raw password never leaves the
 * request handler
 */

const bcrypt = require("bcryptjs");
const config = require("../config/env");

/**
 * Hashing a plain-text password
 *
 * @param {string} plainPassword
 * @returns {Promise<string>} bcrypt hash, e.g. "$2b$12$...."
 */
async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, config.BCRYPT_SALT_ROUNDS);
}

/**
 * Comparing a submitted password against a stored hash.
 * it returns false rather than throwing on an incorrect hash.
 *
 * @param {string} plainPassword
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
async function comparePassword(plainPassword, hash) {
  try {
    return await bcrypt.compare(plainPassword, hash);
  } catch {
    return false;
  }
}

/**
 * We use a dummy hash as a way to prevent a potential hacker from measuring how long it takes after inputting an ivalid email
 * where if it's 250ms (from bcrypt), they would be able to tell which emails are invalid. Especially if we only say "invalid credentials"
 * when returing after a failed login attempt (the user wouldnt know if the password or emails was invalid). Thats why we need the dummy hash fo rthe timing
 * so that a hacker can't figure out which emails are invalid
 */
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing-defence", 12);

async function fakeCompare() {
  await bcrypt.compare("dummy-password-for-timing-defence", DUMMY_HASH);
}

module.exports = { hashPassword, comparePassword, fakeCompare };
