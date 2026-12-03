/**
 * authRoutes.js
 * -----------------------------------------------------------------------
 * Defines the /api/auth endpoints and wires them to authController
 *
 * ROLE 3 additions:
 *  rate limiting on the credential endpoints
 *  validation chains that run before the controller
 *  a JWT-protected route (/me), this proves the tokens guard routes past login
 */

const express = require("express");
const router = express.Router();

const { register, login, getProfile, logout } = require("../controllers/authController");
const { registerRules, loginRules } = require("../middleware/validators/authValidators");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/authMiddleware");
const { authLimiter } = require("../middleware/rateLimiter");

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post("/register", authLimiter, registerRules, validate, register);

// @route   POST /api/auth/login
// @desc    Authenticate a user and issue a JWT
// @access  Public
router.post("/login", authLimiter, loginRules, validate, login);

// @route   GET /api/auth/me
// @desc    Returns the currently authenticated user
// @access  Is protected (needs a valid JWT)
router.get("/me", protect, getProfile);

// @route   POST /api/auth/logout
// @desc    Revokes every token the user has (Part 3 - token revocation)
// @access  Is protected (needs a valid JWT)
router.post("/logout", protect, logout);

module.exports = router;