/**
 * gigController.js (Part 2 - Role 2)
 * -----------------------------------------------------------------------
 * Freelancers create, update, view and delete THEIR OWN gigs.
 * Any logged-in user can browse active gigs.
 *
 * Input has already been checked by the validators (middleware/validators/
 * gigValidators.js) before it reaches these handlers.
 *
 * Security notes:
 *  - The owner is ALWAYS taken from the verified token (req.user.id), never
 *    from the request body, so a user can't create a gig as someone else.
 *  - Only specific fields are copied from the body (no mass assignment), so a
 *    request can't overwrite freelancerId or _id.
 *  - Update/delete check ownership. Admins may delete any gig (moderation).
 *  - All errors go to the global error handler via next().
 * -----------------------------------------------------------------------
 */
const Gig = require("../models/Gig");
const AppError = require("../utils/AppError");
const CATEGORIES = require("../utils/gigCategories");

const round2 = (n) => Math.round(n * 100) / 100;
const isOwner = (gig, user) => gig.freelancerId === String(user.id);

/**
 * GET /api/gigs/categories
 */
async function getCategories(req, res, next) {
  try {
    return res.status(200).json({ success: true, data: CATEGORIES });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/gigs  (freelancer)
 */
async function createGig(req, res, next) {
  try {
    const { title, description, price, category, deliveryDays } = req.body;

    const gig = await Gig.create({
      freelancerId: String(req.user.id),
      freelancerName: req.user.name,
      title,
      description,
      price: round2(price),
      category: category || "other",
      deliveryDays,
    });

    return res.status(201).json({
      success: true,
      message: "Gig created successfully.",
      data: gig,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/gigs  (any logged-in user)
 * Browse active gigs, newest first. Supports ?page=&limit=&category=
 */
async function listGigs(req, res, next) {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;

    const filter = { isActive: true };
    if (req.query.category) {
      filter.category = req.query.category;
    }

    const [gigs, total] = await Promise.all([
      Gig.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Gig.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: gigs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/gigs/mine  (freelancer)
 * All of the caller's own gigs, including inactive ones.
 */
async function getMyGigs(req, res, next) {
  try {
    const gigs = await Gig.find({ freelancerId: String(req.user.id) }).sort({
      createdAt: -1,
    });
    return res.status(200).json({ success: true, data: gigs });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/gigs/:id
 * Inactive gigs are only visible to their owner.
 */
async function getGig(req, res, next) {
  try {
    const gig = await Gig.findById(req.params.id);

    if (!gig || (!gig.isActive && !isOwner(gig, req.user))) {
      throw new AppError(404, "Gig not found.");
    }

    return res.status(200).json({ success: true, data: gig });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/gigs/:id  (owner only)
 * Only the fields that are sent are changed.
 */
async function updateGig(req, res, next) {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) {
      throw new AppError(404, "Gig not found.");
    }

    if (!isOwner(gig, req.user)) {
      throw new AppError(403, "You can only modify your own gigs.");
    }

    //Copy only the allowed fields that were actually sent. Naming them in the
      // destructuring is the allow-list: anything else in the body is ignored.
    const { title, description, category, isActive, deliveryDays, price } = req.body;
    const updates = Object.fromEntries(
      Object.entries({ title, description, category, isActive, deliveryDays })
        .filter(([, value]) => value !== undefined)
    );
    if (price !== undefined) updates.price = round2(price);

    if (Object.keys(updates).length === 0) {
      throw new AppError(400, "No valid fields were provided to update.");
    }

    gig.set(updates);
    await gig.save();

    return res.status(200).json({
      success: true,
      message: "Gig updated successfully.",
      data: gig,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/gigs/:id  (owner, or admin for moderation)
 * Past bookings and transactions are kept so income history stays accurate.
 */
async function deleteGig(req, res, next) {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) {
      throw new AppError(404, "Gig not found.");
    }

    if (req.user.role !== "admin" && !isOwner(gig, req.user)) {
      throw new AppError(403, "You can only delete your own gigs.");
    }

    await gig.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Gig deleted successfully.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCategories,
  createGig,
  listGigs,
  getMyGigs,
  getGig,
  updateGig,
  deleteGig,
};
