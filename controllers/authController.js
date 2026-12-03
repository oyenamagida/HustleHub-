/**
 * authController.js
 * -----------------------------------------------------------------------
 * Handles the business logic for registration and login.
 *
 * SCOPE (Role 2 - Core API & Auth Functionality):
 *  - Route handling, request/response structure, status codes
 *  - Basic presence validation and duplicate-user checks
 *  - Clean separation from routes and models
 *
 * Role 3, doing security hardening:
 * Passwords now hashed with bcrypt before storage; no plain text retained
 *  JWT is issued on a successful login
 *  Field-level validation has been moved out to middleware/validators
 *  All errors are now handed over to the global error handler using next()
 *
 * Part 3 (Role 3): account lockout. After 5 wrong passwords in a row, the
 * ACCOUNT itself (not just the IP) is locked for 15 minutes. This is
 * separate from the existing rate limiter, which only slows down requests
 * from one IP address, a distributed attacker spread across many IPs would
 * get past that limiter but still gets stopped here.
 *
 * Part 3 (Role 3): logout. POST /api/auth/logout revokes every token the
 * user currently has, so a stolen token stops working as soon as the real
 * owner logs out.
 *
 * the handlers are "async" and every throw is passed to next()"
 */

const{
  findUserByEmail,
  createUser,
  toSafeUser,
  isLocked,
  recordFailedLogin,
  resetFailedLogins,
  revokeTokens,
} = require("../models/userModel");
const{
  hashPassword,
  comparePassword,
  fakeCompare,
} = require("../utils/password");
const { generateToken } = require("../utils/jwt");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

/**
 * POST /api/auth/register
 * Since the input has already been validated by registerRules and validate, so req.body can now be trusted
 */
async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    //Duplicate user check
    if ( await findUserByEmail(email)) {
      throw new AppError(409, "A user with this email already exists.");
    }

    //Hashing before storage. The plain password is never persisted, never logged, and goes out of scope when this function returns
    const passwordHash = await hashPassword(password);

    const newUser = await createUser({ name, email, passwordHash, role });

    return res.status(201).json({
      success: true,
      message: "User registered successfully.",
      data: toSafeUser(newUser),
    });
    } catch (error) {
    if (error.code === 11000) {
      return next(new AppError(409, "A user with this email already exists."));
    }
    return next(error);
  
  }
}

/**
 * POST /api/auth/login
 * This will return a signed JWT on success
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await findUserByEmail(email);

    

    if (!user) {
      //using equivalent CPU time to a real bcrypt comparison so that response timing does not reveal whether the email is registered.
      await fakeCompare(); //this uses that dummy
      logger.warn("Login failed: unknown email", { email, ip: req.ip });
      throw new AppError(401, "Invalid email or password.");
    }

    if (isLocked(user)) {
      logger.warn("Login blocked: account locked", {
        email,
        ip: req.ip,
        lockUntil: user.lockUntil,
      });
      throw new AppError(
        423,
        "This account is temporarily locked due to repeated failed login attempts. Please try again later."
      );
    }

    const isMatch = await comparePassword(password, user.passwordHash);

    

    if (!isMatch) {
      //identical message and status to the unknown-email case above,
      //if we had a "email not found" or "password does not match" replys, would let an attacker record valid account addresses
      await recordFailedLogin(user);
      logger.warn("Login failed: wrong password", {
        email,
        ip: req.ip,
        failedAttempts: user.failedLoginAttempts,
        nowLocked: isLocked(user),
      });
      throw new AppError(401, "Invalid email or password.");
    }

    await resetFailedLogins(user);

    const token = generateToken(user);

    logger.info("Login succeeded", { userId: user.id, email: user.email, ip: req.ip });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: toSafeUser(user),
      token,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 *this shows the requirement that JWT protects routes
 * beyond login. `protect` has already verified the token and populated
 * req.user, so now no re-checking is needed here
 */
async function getProfile(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: "Authenticated user retrieved successfully.",
      data: req.user,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/logout
 * `protect` has already checked the token. Increasing the user's tokenVersion
 * makes this token, and every other token the user has, invalid from now on.
 */
async function logout(req, res, next) {
  try {
    await revokeTokens(req.user.id);

    logger.info("Logout: all tokens revoked", { userId: req.user.id, ip: req.ip });

    return res.status(200).json({
      success: true,
      message: "Logged out. All active sessions for this account have ended.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  getProfile,
  logout,
};