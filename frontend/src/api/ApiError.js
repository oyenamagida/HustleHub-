//theres one error type for every failed API call, whether it came from our mock or
//the real backend
export default class ApiError extends Error {
  constructor(status, message, { errors = [], reference = null } = {}) {
    super(message);

    this.name = "ApiError";
    this.status = status;   //HTTP status code (0, could not reach the server)
    this.errors = errors;   //[{ field, message }] from a 400 validation failure
    this.reference = reference;     //support id from the backend's error handler
  }
}

// turns any thrown value into a message that is 'safe' to show a user
//will only show messages that our API deliberately wrote. Anything else
// (a JavaScript TypeError, a network stack trace) is turned into a generic sentence,
// so internal details never get displayed on the screen
export function toUserMessage(error) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

//Converts the backend's [{ field, message }] list into { field: message },
export function toFieldErrors(error) {
  if (!(error instanceof ApiError)) return {};
  return Object.fromEntries(error.errors.map((e) => [e.field, e.message]));
}
