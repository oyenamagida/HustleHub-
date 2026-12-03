/**
 * userModel.js
 * Users are now stored in MongoDB (Part 2) instead of an in-memory array,
 * so accounts survive server restarts.
 *
 * The exported function names are the same as before, but they are now async
 * (they return promises), so callers must use `await`.
 *
 * Part 3 (Role 3): account lockout fields added. Separate from the existing
 * IP-based rate limiter, this tracks failed logins per ACCOUNT, so repeated
 * wrong passwords against one email lock that account regardless of which
 * IP they came from.
 *
 * Part 3 (Role 3): token revocation. Every JWT carries the user's
 * tokenVersion. Logging out increases the number, so every token issued
 * before that moment stops working straight away instead of staying valid
 * until it expires.
 */
const mongoose = require("mongoose");

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes, same window as the rate limiters

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: {
      type: String,
      required: true,
      unique: true, // the database itself refuses duplicate emails
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["client", "freelancer", "admin"], default: "client" },

    // Account lockout (Part 3 - Role 3)
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },

    // Token revocation (Part 3 - Role 3). Must match the "tv" claim in a JWT.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

// A MongoDB id is exactly 24 hex characters. Anything else (a tampered token,
// or an old pre-database token with id "1") is treated as "no such user".
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

async function findUserByEmail(email) {
  return User.findOne({ email: String(email).toLowerCase() });
}

async function findUserById(id) {
  if (!OBJECT_ID_PATTERN.test(String(id))) return null;
  return User.findById(String(id));
}

async function createUser({ name, email, passwordHash, role }) {
  return User.create({ name, email, passwordHash, role });
}

// Strip the credential field before a user is sent to a client
function toSafeUser(user) {
  if (!user) return null;
  return {
    id: user.id, // Mongoose gives every document an `id` string
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

// True while the account is still within its lockout window.
function isLocked(user) {
  return !!(user.lockUntil && user.lockUntil.getTime() > Date.now());
}

// Called after a wrong password. Locks the account once the limit is hit.
async function recordFailedLogin(user) {
  user.failedLoginAttempts += 1;

  if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    user.failedLoginAttempts = 0; // the count's job is done, the lock takes over
  }

  await user.save();
  return user;
}

// Called after a successful login, clears any lockout history.
async function resetFailedLogins(user) {
  if (user.failedLoginAttempts !== 0 || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();
  }
}

// Called on logout. Increasing tokenVersion invalidates every token this user
// already has. $inc is a single atomic update, so two logouts at the same
// time can't overwrite each other.
async function revokeTokens(userId) {
  await User.updateOne({ _id: String(userId) }, { $inc: { tokenVersion: 1 } });
}

module.exports = {
  User,
  findUserByEmail,
  findUserById,
  createUser,
  toSafeUser,
  isLocked,
  recordFailedLogin,
  resetFailedLogins,
  revokeTokens,
};