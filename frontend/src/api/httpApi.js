//Api client: talks to the Express backend.
// Same function names, inputs and outputs as our mockApi.js.

import ApiError from "./ApiError";
import { getToken, notifySessionExpired } from "./session";

const BASE_URL = "/api";

// MongoDB names its ids "_id"; the pages use "id".
// Object.fromEntries creates plain own properties, so a key such as "__proto__"
  // in a response can never change the new object's prototype (result[key] = ... could)
function normalise(value) {
  if (Array.isArray(value)) return value.map(normalise);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "__v")
      .map(([key, val]) => (key === "_id" ? ["id", String(val)] : [key, normalise(val)]))
  );
}

async function request(path, { method = "GET", body } = {}) {
  const token = getToken();
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    //Server down, proxy not running, or no network
    throw new ApiError(0, "Unable to reach the server. Please try again shortly.");
  }

  //Our backend always answers with JSON, but a proxy error page might not
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    // The token was rejected (expired / tampered / user deleted), sign out.
    if (response.status === 401 && token) notifySessionExpired();
    //502-504 come from the proxy when the backend itself is not running.
    const fallback =
      response.status >= 502
        ? "Unable to reach the server. Please try again shortly."
        : "The request failed. Please try again.";
    throw new ApiError(response.status, payload.message || fallback, {
      errors: payload.errors || [],
      reference: payload.reference || null,
    });
  }
  return payload;
}

const dataOf = (payload) => normalise(payload.data);

//encodeURIComponent stops an id like "../auth/me" changing which URL is called
const gigPath = (id) => `/gigs/${encodeURIComponent(id)}`;

//Auth

export async function register({ name, email, password, role }) {
  // Only these four fields are sent (confirmPassword stays in the browser)
  return dataOf(await request("/auth/register", { method: "POST", body: { name, email, password, role } }));
}

export async function login(email, password) {
  const payload = await request("/auth/login", { method: "POST", body: { email, password } });
  return { user: normalise(payload.data), token: payload.token };
}

//Tells the server to revoke this user's tokens (Part 3), so the token
// can't be reused after logout even if someone copied it
export async function logout() {
  await request("/auth/logout", { method: "POST" });
}

//Gigs

export async function getGigs() {
  return dataOf(await request("/gigs?limit=50"));
}

export async function getMyGigs() {
  return dataOf(await request("/gigs/mine"));
}

export async function getGig(id) {
  return dataOf(await request(gigPath(id)));
}

export async function createGig(input) {
  return dataOf(await request("/gigs", { method: "POST", body: input }));
}

export async function updateGig(id, input) {
  return dataOf(await request(gigPath(id), { method: "PUT", body: input }));
}

export async function deleteGig(id) {
  await request(gigPath(id), { method: "DELETE" });
}

//Bookings, transactions and income

export async function createBooking(input) {
  return dataOf(await request("/bookings", { method: "POST", body: input }));
}

export async function getBookings() {
  //The backend keeps the transaction reference on the transaction, and calls
  // the price "priceAtBooking". Fetch both lists and join them by booking id
  const [bookings, transactions] = await Promise.all([
    request("/bookings/me").then(dataOf),
    request("/transactions/me").then(dataOf),
  ]);
  const referenceFor = new Map(transactions.map((t) => [t.bookingId, t.reference]));
  return bookings.map((b) => ({
    ...b,
    amount: b.priceAtBooking,
    transactionReference: referenceFor.get(b.id) || "-",
  }));
}

export async function getTransactions() {
  return dataOf(await request("/transactions/me"));
}

export async function getIncomeSummary() {
  const summary = dataOf(await request("/transactions/income"));
  //The backend counts transactions; one paid booking = one transaction
  return { ...summary, bookingCount: summary.transactionCount };
}