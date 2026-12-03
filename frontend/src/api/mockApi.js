//Our mock API: 

// Every function here has the same name, inputs and outputs as the real
// client in httpApi.js, and it follows the same rules as the backend :
// login required, role checks, ownership checks, validation. This lets the
// whole UI (including its error handling) to be built and tested before our
// backend routes exist. Data resets whenever the page is reloaded since its not stored

import ApiError from "./ApiError";
import { getToken, notifySessionExpired } from "./session";
import {
  MOCK_PASSWORD,
  TAX_RATE,
  seedUsers,
  seedGigs,
  seedBookings,
  seedTransactions,
} from "./mockData";
import {
  validateRegister,
  validateGig,
  validateBooking,
  toGigPayload,
  hasErrors,
} from "../utils/validators";
 
let db;
 
//Puts the sample data back to its starting state
export function resetMockData() {
  db = {
    users: structuredClone(seedUsers),
    gigs: structuredClone(seedGigs),
    bookings: structuredClone(seedBookings),
    transactions: structuredClone(seedTransactions),
  };
}
resetMockData();
 
//put  short pause heer so that loading messages are visible, like how a real network call would work
const delay = () =>
  new Promise((resolve) => setTimeout(resolve, import.meta.env.MODE === "test" ? 0 : 300));
 
const newId = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const round2 = (n) => Math.round(n * 100) / 100;
const copy = (value) => structuredClone(value);
 

 
//checks who is calling
function currentUser() {
  const token = getToken();
  const user = token && db.users.find((u) => token === `mock.${u.id}`);
  if (!user) {
    if (token) notifySessionExpired(); // token no longer valid
    throw new ApiError(401, "Authentication required.");
  }
  return user;
}

//plays the role of authorise("freelancer") / authorise("client").
function requireRole(user, role) {
  if (user.role !== role) {
    throw new ApiError(403, "You do not have permission to access this resource.");
  }
}

function throwIfInvalid(errors) {
  if (hasErrors(errors)) {
    throw new ApiError(400, "Validation failed.", {
      errors: Object.entries(errors).map(([field, message]) => ({ field, message })),
    });
  }
}

function findGig(id) {
  const gig = db.gigs.find((g) => g.id === id);
  if (!gig) throw new ApiError(404, "Gig not found.");
  return gig;
}

//checks a user's ownership, freelancers may only change their own gigs
function findOwnGig(user, id) {
  const gig = findGig(id);
  if (gig.freelancerId !== user.id) {
    throw new ApiError(403, "You can only change your own gigs.");
  }
  return gig;
}

// Clients can see records they paid for; freelancers see records they earned
function onlyMine(records, user) {
  const ownerOf = (r) => (user.role === "freelancer" ? r.freelancerId : r.clientId);
  return copy(records.filter((r) => ownerOf(r) === user.id));
}
 
const publicUser = ({ id, name, email, role, createdAt }) => ({ id, name, email, role, createdAt });
 
//Auth
export async function register(input) {
  await delay();
  throwIfInvalid(validateRegister(input));
  const email = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email === email)) {
    throw new ApiError(409, "A user with this email already exists.");
  }
  const user = {
    id: newId("u"),
    name: input.name.trim(),
    email,
    role: input.role,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);  // no password is stored
  return publicUser(user);
}

export async function login(email, password) {
  await delay();
  const user = db.users.find((u) => u.email === String(email).trim().toLowerCase());
  //Same message whether the email or the password is wrong
  if (!user || password !== MOCK_PASSWORD) {
    throw new ApiError(401, "Invalid email or password.");
  }

  return { user: publicUser(user), token: `mock.${user.id}` };
}

//Mock tokens aren't real, so there is nothing to revoke here
export async function logout() {
  await delay();
}

//Gigs

export async function getGigs() {
  await delay();
  currentUser();
  return copy(db.gigs);
}
export async function getMyGigs() {
  await delay();
  const user = currentUser();
  requireRole(user, "freelancer");
  return copy(db.gigs.filter((g) => g.freelancerId === user.id));
}
export async function getGig(id) {
  await delay();
  currentUser();
  return copy(findGig(id));
}
export async function createGig(input) {
  await delay();
  const user = currentUser();
  requireRole(user, "freelancer");
  throwIfInvalid(validateGig(input));
  const now = new Date().toISOString();
  const gig = {
    id: newId("g"),
    ...toGigPayload(input),
    freelancerId: user.id,  //gets from the "token", not from the request body
    freelancerName: user.name,
    createdAt: now,
    updatedAt: now,
  };
  db.gigs.push(gig);
  return copy(gig);
}
 
export async function updateGig(id, input) {
  await delay();
  const user = currentUser();
  requireRole(user, "freelancer");
  const gig = findOwnGig(user, id);
  throwIfInvalid(validateGig(input));
  Object.assign(gig, toGigPayload(input), { updatedAt: new Date().toISOString() });
  return copy(gig);
}
 
export async function deleteGig(id) {
  await delay();
  const user = currentUser();
  requireRole(user, "freelancer");
  findOwnGig(user, id);
  db.gigs = db.gigs.filter((g) => g.id !== id);
}
 
//Bookings, transactions and income
 
export async function createBooking(input) {
  await delay();
  const user = currentUser();
  requireRole(user, "client");
  throwIfInvalid(validateBooking(input));
  const gig = findGig(input.gigId);
  const now = new Date().toISOString();
  const reference = "TXN-" + Date.now().toString(36).toUpperCase();
 
  const booking = {
    id: newId("b"),
    gigId: gig.id,
    gigTitle: gig.title,
    clientId: user.id,
    clientName: user.name,
    freelancerId: gig.freelancerId,
    freelancerName: gig.freelancerName,
    amount: gig.price,  //the price comes from the gig, not from the client
    scheduledDate: input.scheduledDate,
    notes: String(input.notes ?? "").trim(),
    status: "confirmed",    //the simulated payments always succeeds
    transactionReference: reference,
    createdAt: now,
  };
  const transaction = {
    id: newId("t"),
    reference,
    bookingId: booking.id,
    gigTitle: gig.title,
    clientId: user.id,
    freelancerId: gig.freelancerId,
    amount: gig.price,
    status: "completed",
    createdAt: now,
  };
 
  db.bookings.push(booking);
  db.transactions.push(transaction);
  return copy({ booking, transaction });
}
 
export async function getBookings() {
  await delay();
  return onlyMine(db.bookings, currentUser());
}
 
export async function getTransactions() {
  await delay();
  return onlyMine(db.transactions, currentUser());
}
 
export async function getIncomeSummary() {
  await delay();
  const user = currentUser();
  requireRole(user, "freelancer");
  const earned = db.transactions.filter((t) => t.freelancerId === user.id);
  const totalIncome = round2(earned.reduce((sum, t) => sum + t.amount, 0));
  const estimatedTax = round2(totalIncome * TAX_RATE);
  return {
    totalIncome,
    bookingCount: earned.length,
    taxRate: TAX_RATE,
    estimatedTax,
    netIncome: round2(totalIncome - estimatedTax),
  };
}