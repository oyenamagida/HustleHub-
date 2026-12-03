/**
 * Gig input validation (Part 2 - Role 2).
 *
 * Same approach as authValidators: define exactly what is acceptable
 * (allow-list) and reject everything else. Angle brackets are rejected in
 * free-text fields so markup can't be stored, and each value must have the
 * right TYPE, which stops NoSQL operator objects like {"$ne": 1} getting
 * through.
 */
const { body, query } = require("express-validator");
const CATEGORIES = require("../../utils/gigCategories");

const TITLE_PATTERN = /^[^<>\r\n]{3,100}$/;
const DESCRIPTION_PATTERN = /^[^<>]{10,1000}$/;
const MIN_PRICE = 0.01;
const MAX_PRICE = 1000000;

// Price must be a real JSON number (not "500", not an object)
function isValidPrice(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= MIN_PRICE &&
    value <= MAX_PRICE
  );
}

// isActive must be a real JSON boolean
function isBoolean(value) {
  return typeof value === "boolean";
}

/**
 * Builds the field rules. On create every main field is required; on update
 * every field is optional (only what is sent is changed).
 */
function buildGigRules(isUpdate) {
  const field = (name, label) => {
    const chain = body(name);
    return isUpdate
      ? chain.optional()
      : chain.exists({ checkNull: true }).withMessage(`${label} is required.`).bail();
  };

  return [
    field("title", "Title")
      .isString().withMessage("Title must be text.").bail()
      .trim()
      .matches(TITLE_PATTERN)
      .withMessage("Title must be 3-100 characters and cannot contain < or >."),

    field("description", "Description")
      .isString().withMessage("Description must be text.").bail()
      .trim()
      .matches(DESCRIPTION_PATTERN)
      .withMessage("Description must be 10-1000 characters and cannot contain < or >."),

    field("price", "Price")
      .custom(isValidPrice)
      .withMessage("Price must be a number between 0.01 and 1,000,000."),

    body("category")
      .optional()
      .isString().withMessage("Category must be text.").bail()
      .trim()
      .toLowerCase()
      .isIn(CATEGORIES)
      .withMessage(`Category must be one of: ${CATEGORIES.join(", ")}.`),


    body("deliveryDays")
      .optional()
      .custom((value) => Number.isInteger(value) && value >= 1 && value <= 90)
      .withMessage("Delivery time must be a whole number of days from 1 to 90."),

    body("isActive")
      .optional()
      .custom(isBoolean)
      .withMessage("isActive must be true or false."),
  ];
}

const createGigRules = buildGigRules(false);
const updateGigRules = buildGigRules(true);

// GET /api/gigs?page=&limit=&category=
const listGigRules = [
  query("page")
    .optional()
    .isString().withMessage("Page must be a number.").bail()
    .isInt({ min: 1, max: 10000 }).withMessage("Page must be a whole number of 1 or more.")
    .toInt(),

  query("limit")
    .optional()
    .isString().withMessage("Limit must be a number.").bail()
    .isInt({ min: 1, max: 50 }).withMessage("Limit must be between 1 and 50.")
    .toInt(),

  query("category")
    .optional()
    .isString().withMessage("Category must be text.").bail()
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(", ")}.`),
];

module.exports = { createGigRules, updateGigRules, listGigRules };
