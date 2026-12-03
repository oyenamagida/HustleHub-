/**
 * gigRoutes.js (Part 2 - Role 2)
 * Every route needs a valid JWT. Order of middleware on each route:
 *   protect (who are you?) -> authorise (are you allowed?) -> validators
 *   -> validate (reject bad input) -> controller
 *
 * "/categories" and "/mine" are declared BEFORE "/:id" so Express doesn't
 * treat those words as an id.
 */
const express = require("express");
const router = express.Router();

const gig = require("../controllers/gigController");
const { protect, authorise } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { idParamRule } = require("../middleware/validators/commonValidators");
const {
  createGigRules,
  updateGigRules,
  listGigRules,
} = require("../middleware/validators/gigValidators");

router.use(protect);

// @route   GET /api/gigs/categories
// @access  Any logged-in user
router.get("/categories", gig.getCategories);

// @route   GET /api/gigs
// @desc    Browse active gigs
// @access  Any logged-in user
router.get("/", listGigRules, validate, gig.listGigs);

// @route   GET /api/gigs/mine
// @access  Freelancer
router.get("/mine", authorise("freelancer"), gig.getMyGigs);

// @route   GET /api/gigs/:id
// @access  Any logged-in user
router.get("/:id", idParamRule, validate, gig.getGig);

// @route   POST /api/gigs
// @access  Freelancer
router.post("/", authorise("freelancer"), createGigRules, validate, gig.createGig);

// @route   PUT /api/gigs/:id
// @access  Freelancer (owner only)
router.put(
  "/:id",
  authorise("freelancer"),
  idParamRule,
  updateGigRules,
  validate,
  gig.updateGig
);

// @route   DELETE /api/gigs/:id
// @access  Freelancer (owner only) or admin
router.delete(
  "/:id",
  authorise("freelancer", "admin"),
  idParamRule,
  validate,
  gig.deleteGig
);

module.exports = router;
