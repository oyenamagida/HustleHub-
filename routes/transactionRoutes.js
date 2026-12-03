/**
 * transactionRoutes.js (Part 2 - Role 2)
 */
const express = require("express");
const router = express.Router();

const tx = require("../controllers/transactionController");
const { protect, authorise } = require("../middleware/authMiddleware");

router.use(protect);

// @route   GET /api/transactions/me
// @access  Client (payments made) or Freelancer (payments received)
router.get("/me", authorise("client", "freelancer"), tx.getMyTransactions);

// @route   GET /api/transactions/income
// @desc    Total income plus breakdown by gig and by month
// @access  Freelancer
router.get("/income", authorise("freelancer"), tx.getIncomeSummary);

module.exports = router;
