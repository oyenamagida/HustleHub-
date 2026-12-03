import { localISODate } from "./format";

// These rules follow the same rules as our part 1 the backend's allow-lists. they are only  for
//user experience, it gives instant feedback without having to to our backend then coming back

// The backend checks everything again, we want this cause anything that runs in the
//browser can be bypassed (e.g. DevTools, Postman, curl)

//same patterns as the Part 1 backend (middleware/validators/authValidators.js)
// \u00C0-\u00FF are accented Latin letters, written as character codes so they
// are easy to type. \u00D7 and \u00F7 (the multiply and divide signs) are skipped
export const NAME_PATTERN = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF][A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF '.-]{1,49}$/;
export const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const PASSWORD_PATTERN =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}$/;

//the gig title: letters, numbers, spaces and basic punctuation only.
export const GIG_TITLE_PATTERN = /^[A-Za-z0-9\u00C0-\u00FF .,'&()!?:-]{5,100}$/;

// letters, numbers, whitespace and everyday punctuation. There is no < or > in the list, this will prevent HTML tags from being typed in
export const FREE_TEXT_PATTERN = /^[A-Za-z0-9\u00C0-\u00FF\s.,;:'"!?()&%@#/+-]*$/;


export const CATEGORY_LABELS = {
  design: "Design",
  development: "Development",
  writing: "Writing",
  marketing: "Marketing",
  video: "Video",
  audio: "Audio",
  consulting: "Consulting",
  other: "Other",
};
export const CATEGORIES = Object.keys(CATEGORY_LABELS);
 
//A Map only returns labels we put in it. A plain object lookup would also
  // return inherited properties, e.g. CATEGORY_LABELS["constructor"].
const CATEGORY_LABEL_MAP = new Map(Object.entries(CATEGORY_LABELS));

// "development" -> "Development" (falls back to the raw value if unknown)
export function categoryLabel(value) {
  return CATEGORY_LABEL_MAP.get(value) || value;
}

// "admin" is not here since nobody can register themselves as an admin
export const PUBLIC_ROLES = ["client", "freelancer"];

//this turns undefined/null/numbers into a trimmed string so that .test() wont crashes
const text = (value) => String(value ?? "").trim();

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

//made it so that each validation function returns {} when valid, or { fieldName: "message" }.

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL_PATTERN.test(text(email))) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Password is required.";
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword, role }) {
  const errors = {};
  if (!NAME_PATTERN.test(text(name))) {
    errors.name = "Name must be 2-50 letters (spaces, hyphens and apostrophes are allowed).";
  }
  if (!EMAIL_PATTERN.test(text(email))) errors.email = "Enter a valid email address.";
  if (!PASSWORD_PATTERN.test(String(password ?? ""))) {
    errors.password =
      "Password must be 8-72 characters with an uppercase letter, a lowercase letter, a number and a special character.";
  }
  //The form will send confirmPassword; the mock API calls this without it.
  if (confirmPassword !== undefined && confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match.";
  }
  if (!PUBLIC_ROLES.includes(role)) errors.role = "Choose client or freelancer.";
  return errors;
}

export function validateGig(values) {
  const errors = {};
  const description = text(values.description);
  const price = Number(values.price);
  const days = Number(values.deliveryDays);

  if (!GIG_TITLE_PATTERN.test(text(values.title))) {
    errors.title = "Title must be 5-100 characters: letters, numbers and basic punctuation only.";
  }
  if (description.length < 20 || description.length > 1000) {
    errors.description = "Description must be 20-1000 characters.";
  } else if (!FREE_TEXT_PATTERN.test(description)) {
    errors.description = "Description contains characters that are not allowed (such as < or >).";
  }
   if (!CATEGORIES.includes(values.category)) errors.category = "Choose a category."; if (!/^\d+$|^\d+\.\d{1,2}$/.test(text(values.price)) || price < 50 || price > 100000) {
    errors.price = "Price must be from R50 to R100 000, with at most 2 decimals.";
  }
  if (!Number.isInteger(days) || days < 1 || days > 90) {
    errors.deliveryDays = "Delivery time must be a whole number of days from 1 to 90.";
  }
  return errors;
}

export function validateBooking({ scheduledDate, notes }) {
  const errors = {};
  const date = text(scheduledDate);
  const maxDate = localISODate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000));

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.scheduledDate = "Choose a start date.";

  else if (date < localISODate()) errors.scheduledDate = "The start date cannot be in the past.";

  else if (date > maxDate) errors.scheduledDate = "The start date must be within the next year.";


  const cleanNotes = text(notes);
  if (cleanNotes.length > 300) {
    errors.notes = "Notes can be at most 300 characters.";
  } else if (!FREE_TEXT_PATTERN.test(cleanNotes)) {
    errors.notes = "Notes contain characters that are not allowed (such as < or >).";
  }
  return errors;
}

//here we build the exact object sent to the API for a gig. Only the five known
// fields are copied, so nothing extra (like a forged freelancerId) can get into the request
export function toGigPayload(values) {
  return {
    title: text(values.title),
    description: text(values.description),
    category: values.category,
    price: Number(values.price),
    deliveryDays: Number(values.deliveryDays),
  };
}



