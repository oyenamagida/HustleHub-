/**
 * JWT validation and role authorisation (Role 3).
 *
 * Requirement from assignment: "JWT must be used to protect API routes beyond
 * login and must be validated on each protected request."
 *
 * Users now live in MongoDB (Part 2), so protect() is async.
 *
 * Part 3 (Role 3): protect() also checks the token's "tv" claim against the
 * user's current tokenVersion, so a token issued before the user logged out
 * is rejected even though its signature and expiry are still valid.
 */

const { verifyToken } = require("../utils/jwt");
const { findUserById } = require("../models/userModel");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

// Verify the token and attach the authenticated user to the request.
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    // the format thats expected: "Authorization: Bearer <token>"
    if (!authHeader.startsWith("Bearer ")) {
      return next(new AppError(401, "Authentication required. Provide a bearer token."));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, "Authentication required."));
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      // Don't expose why a token was rejected, as that helps an attacker
      if (error.name === "TokenExpiredError") {
        return next(new AppError(401, "Session has expired. Please log in again."));
      }
      return next(new AppError(401, "Invalid authentication token."));
    }

    // A valid token can still belong to a deleted account
    const user = await findUserById(payload.id);
    if (!user) {
      return next(new AppError(401, "Invalid authentication token."));
    }

    // A valid token can also have been revoked by a logout (Part 3)
    if ((payload.tv || 0) !== (user.tokenVersion || 0)) {
      logger.warn("Revoked token rejected", { userId: user.id, ip: req.ip });
      return next(new AppError(401, "Session has ended. Please log in again."));
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Restricts a route to specific roles. It has to run after protect.
 * Usage: router.get("/admin/users", protect, authorise("admin"), handler)
 */
function authorise(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required."));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "You do not have permission to access this resource.")
      );
    }

    return next();
  };
}

module.exports = { protect, authorise };