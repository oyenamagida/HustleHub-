/**
 * The fixed list of gig categories (allow-list).
 * Used by the Gig model, the validators and the GET /api/gigs/categories
 * endpoint, so the React frontend can build its dropdown from one source.
 */
module.exports = [
  "design",
  "development",
  "writing",
  "marketing",
  "video",
  "audio",
  "consulting",
  "other",
];
