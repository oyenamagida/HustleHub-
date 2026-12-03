/**
 * Input validation and RegEx rules (Role 3).
 *
 * Requirement from our assignment: "All user input must be validated before processing.
 * Invalid or malicious input must not be accepted"
 *
 * We won't try to block all kinds of malicious inputs, we'll only list what can be accepted
 *  we'll define the exact shape of "acceptable" input with a RegEx pattern and reject
 *  everything else
 *
 */

const { body } = require("express-validator");

//RegEx allow-list patterns   

// Letters, spaces, hyphens, apostrophes and full stops
// must have ^...$ so the whole string must match, whereas without,
// it would be accepted for e.g. "Bob<malicous script>" because "Bob" matches
const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ '.-]{1,49}$/;

//email pattern rule: local-part@domain.tld (+2 letters)
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

// Password pattern: at least one lowercase, one uppercase, one digit, one special char, no whitespace, minimum 8 characters
const PASSWORD_PATTERN =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}$/;
// a normal user will only be able to create these two roles.
const PUBLIC_ROLES = ["client", "freelancer"];

//Validation chains
/**
 * POST /api/auth/register
 */
const registerRules = [
  body("name")
    .exists({ checkNull: true })
    .withMessage("Name is required.").bail().isString()
    .withMessage("Name must be text.").bail().trim()
    .matches(NAME_PATTERN)
    .withMessage(
      "Name must be 2-50 characters and may only contain letters, spaces, hyphens and apostrophes."
    //)
  ),//.escape(), // gets rid of any HTML control characters before storage

  body("email")
    .exists({ checkNull: true })
    .withMessage("Email is required.").bail().isString()
    .withMessage("Email must be text.").bail().trim().toLowerCase()
    .matches(EMAIL_PATTERN)
    .withMessage("A valid email address is required.").bail().isLength({ max: 254 })
    .withMessage("Email address is too long."),

  body("password")
    .exists({ checkNull: true })
    .withMessage("Password is required.").bail().isString()
    .withMessage("Password must be text.").bail()
    .matches(PASSWORD_PATTERN)
    .withMessage(
      "Password must be 8-72 characters and include an uppercase letter, a lowercase letter, a number and a special character."
    ),

  body("role")
    .optional({ values: "falsy" }).isString()
    .withMessage("Role must be text.").bail().trim().toLowerCase().isIn(PUBLIC_ROLES)
    .withMessage("Role must be either 'client' or 'freelancer'."),
  // we didn't include 'admin' in PUBLIC_ROLES because
  //if the public endpoint accepted it, anyone could grant themselves
  //administrator rights by adding one field to the request body 
];

/**
 * Login validations
 */
const loginRules = [
  body("email")
    .exists({ checkNull: true })
    .withMessage("Email is required.").bail().isString()
    .withMessage("Email must be text.").bail().trim().toLowerCase()
    .matches(EMAIL_PATTERN)
    .withMessage("A valid email address is required."),

  body("password")
    .exists({ checkNull: true })
    .withMessage("Password is required.").bail().isString()
    .withMessage("Password must be text.").bail().isLength({ min: 1, max: 72 })
    .withMessage("Password is required."),
];

module.exports = {
  registerRules,
  loginRules,
  patterns: { NAME_PATTERN, EMAIL_PATTERN, PASSWORD_PATTERN },
};
