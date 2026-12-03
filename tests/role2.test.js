/**
 * Part 2 - Role 2 API tests: gigs, bookings, transactions, income.
 * Run with:  npm test
 *
 * Uses the REAL routes, JWT auth (protect/authorise), validators and error
 * handler. Only the database layer is faked (see helpers/fakeModels.js), so
 * no MongoDB needs to be running.
 */
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const { installFakeModels } = require("./helpers/fakeModels");
const fakes = installFakeModels(); // must come before requiring the routes

// Users now live in MongoDB, so fake the user model too (no database needed)
const crypto = require("crypto");
const fakeUsers = [];
const fakeUserModel = {
  async createUser({ name, email, passwordHash, role }) {
    const user = { id: crypto.randomBytes(12).toString("hex"), name, email, passwordHash, role };
    fakeUsers.push(user);
    return user;
  },
  async findUserById(id) { return fakeUsers.find((u) => u.id === String(id)) || null; },
  async findUserByEmail(email) { return fakeUsers.find((u) => u.email === String(email).toLowerCase()) || null; },
  toSafeUser: (u) => u,
};
const userModelFile = require.resolve("../models/userModel");
require.cache[userModelFile] = { id: userModelFile, filename: userModelFile, loaded: true, exports: fakeUserModel };

const { createUser } = require("../models/userModel");
const { generateToken } = require("../utils/jwt");
const { notFoundHandler, errorHandler } = require("../middleware/errorHandler");

const app = express();
app.set("query parser", "simple"); // before the first app.use(), as in server.js
app.use(express.json({ limit: "10kb" }));
app.use("/api/gigs", require("../routes/gigRoutes"));
app.use("/api/bookings", require("../routes/bookingRoutes"));
app.use("/api/transactions", require("../routes/transactionRoutes"));
app.use(notFoundHandler);
app.use(errorHandler);

// Users with real signed JWTs
const makeUser = async (name, role) => {
  const user = await createUser({ name, email: `${name}@test.com`, passwordHash: "x", role });
  return { id: user.id, token: generateToken(user) };
};
let freelancerA, freelancerB, client1, client2, admin;

let server, base, gigId, bookingId;

test.before(async () => {
  freelancerA = await makeUser("freda", "freelancer");
  freelancerB = await makeUser("fred", "freelancer");
  client1 = await makeUser("clive", "client");
  client2 = await makeUser("clara", "client");
  admin = await makeUser("adam", "admin");
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

async function call(method, url, who, body) {
  const headers = { "Content-Type": "application/json" };
  if (who) headers.Authorization = `Bearer ${who.token}`;
  const res = await fetch(base + url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const goodGig = {
  title: "Logo design",
  description: "I will design a clean, modern logo for your brand.",
  price: 500,
  category: "design",
};

test("authentication and roles", async (t) => {
  await t.test("no token -> 401", async () => {
    assert.equal((await call("GET", "/api/gigs")).status, 401);
  });
  await t.test("client cannot create a gig -> 403", async () => {
    assert.equal((await call("POST", "/api/gigs", client1, goodGig)).status, 403);
  });
  await t.test("freelancer cannot create a booking -> 403", async () => {
    const r = await call("POST", "/api/bookings", freelancerA, { gigId: "a".repeat(24) });
    assert.equal(r.status, 403);
  });
  await t.test("client cannot read income -> 403", async () => {
    assert.equal((await call("GET", "/api/transactions/income", client1)).status, 403);
  });
});

test("gig validation and injection resistance", async (t) => {
  await t.test("price as a string -> 400", async () => {
    assert.equal((await call("POST", "/api/gigs", freelancerA, { ...goodGig, price: "500" })).status, 400);
  });
  await t.test("negative price -> 400", async () => {
    assert.equal((await call("POST", "/api/gigs", freelancerA, { ...goodGig, price: -5 })).status, 400);
  });
  await t.test("NoSQL operator object as title -> 400", async () => {
    assert.equal((await call("POST", "/api/gigs", freelancerA, { ...goodGig, title: { $ne: 1 } })).status, 400);
  });
  await t.test("script tag in description -> 400", async () => {
    const r = await call("POST", "/api/gigs", freelancerA, { ...goodGig, description: "<script>alert(1)</script> hello" });
    assert.equal(r.status, 400);
  });
  await t.test("unknown category -> 400", async () => {
    assert.equal((await call("POST", "/api/gigs", freelancerA, { ...goodGig, category: "hacking" })).status, 400);
  });
  await t.test("validation errors never echo the submitted value", async () => {
    const r = await call("POST", "/api/gigs", freelancerA, { ...goodGig, category: "EVIL_MARKER_123" });
    assert.ok(!JSON.stringify(r.body).includes("EVIL_MARKER_123"));
  });
  await t.test("malformed id -> 400 (no database error leaked)", async () => {
    assert.equal((await call("GET", "/api/gigs/not-an-id", freelancerA)).status, 400);
  });
  await t.test("operator-style query string is handled safely", async () => {
    assert.equal((await call("GET", "/api/gigs?category[$ne]=x", client1)).status, 200);
  });
  await t.test("page=abc -> 400", async () => {
    assert.equal((await call("GET", "/api/gigs?page=abc", client1)).status, 400);
  });
});

test("gig CRUD and ownership", async (t) => {
  await t.test("freelancer creates a gig; owner comes from the token, not the body", async () => {
    const r = await call("POST", "/api/gigs", freelancerA, { ...goodGig, freelancerId: String(freelancerB.id) });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.freelancerId, String(freelancerA.id));
    gigId = r.body.data._id;
  });
  await t.test("another freelancer cannot update it -> 403", async () => {
    assert.equal((await call("PUT", `/api/gigs/${gigId}`, freelancerB, { price: 1 })).status, 403);
  });
  await t.test("another freelancer cannot delete it -> 403", async () => {
    assert.equal((await call("DELETE", `/api/gigs/${gigId}`, freelancerB)).status, 403);
  });
  await t.test("owner can update it", async () => {
    const r = await call("PUT", `/api/gigs/${gigId}`, freelancerA, { price: 750 });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.price, 750);
  });
  await t.test("update cannot change the owner via mass assignment", async () => {
    const r = await call("PUT", `/api/gigs/${gigId}`, freelancerA, { freelancerId: "999", title: "Brand logo design" });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.freelancerId, String(freelancerA.id));
  });
  await t.test("update with no valid fields -> 400", async () => {
    assert.equal((await call("PUT", `/api/gigs/${gigId}`, freelancerA, { freelancerId: "999" })).status, 400);
  });
  await t.test("clients can browse the gig", async () => {
    const r = await call("GET", "/api/gigs", client1);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.length, 1);
  });
  await t.test("/mine only returns the caller's gigs", async () => {
    assert.equal((await call("GET", "/api/gigs/mine", freelancerA)).body.data.length, 1);
    assert.equal((await call("GET", "/api/gigs/mine", freelancerB)).body.data.length, 0);
  });
  await t.test("categories endpoint works", async () => {
    const r = await call("GET", "/api/gigs/categories", client1);
    assert.ok(r.body.data.includes("design"));
  });
});

test("bookings create transactions", async (t) => {
  await t.test("invalid gigId -> 400", async () => {
    assert.equal((await call("POST", "/api/bookings", client1, { gigId: "xyz" })).status, 400);
  });
  await t.test("unknown gig -> 404", async () => {
    assert.equal((await call("POST", "/api/bookings", client1, { gigId: "a".repeat(24) })).status, 404);
  });
  await t.test("client books: price comes from the gig, not the request", async () => {
    const r = await call("POST", "/api/bookings", client1, { gigId, price: 1, freelancerId: "999" });
    assert.equal(r.status, 201);
    const { booking, transaction } = r.body.data;
    assert.equal(booking.priceAtBooking, 750);
    assert.equal(transaction.amount, 750);
    assert.equal(transaction.freelancerId, String(freelancerA.id));
    assert.equal(transaction.clientId, String(client1.id));
    assert.match(transaction.reference, /^SIM-[0-9A-F]{16}$/);
    bookingId = booking._id;
  });
  await t.test("a second booking is recorded too", async () => {
    assert.equal((await call("POST", "/api/bookings", client2, { gigId, notes: "Rush job please" })).status, 201);
  });
  await t.test("notes containing markup -> 400", async () => {
    assert.equal((await call("POST", "/api/bookings", client1, { gigId, notes: "<img src=x>" })).status, 400);
  });
});

test("booking and transaction visibility", async (t) => {
  await t.test("client and freelancer involved can view the booking", async () => {
    assert.equal((await call("GET", `/api/bookings/${bookingId}`, client1)).status, 200);
    assert.equal((await call("GET", `/api/bookings/${bookingId}`, freelancerA)).status, 200);
  });
  await t.test("admin can view any booking", async () => {
    assert.equal((await call("GET", `/api/bookings/${bookingId}`, admin)).status, 200);
  });
  await t.test("unrelated users get 404", async () => {
    assert.equal((await call("GET", `/api/bookings/${bookingId}`, client2)).status, 404);
    assert.equal((await call("GET", `/api/bookings/${bookingId}`, freelancerB)).status, 404);
  });
  await t.test("/bookings/me is scoped to the caller", async () => {
    assert.equal((await call("GET", "/api/bookings/me", freelancerA)).body.data.length, 2);
    assert.equal((await call("GET", "/api/bookings/me", client1)).body.data.length, 1);
    assert.equal((await call("GET", "/api/bookings/me", freelancerB)).body.data.length, 0);
  });
  await t.test("/transactions/me is scoped to the caller", async () => {
    assert.equal((await call("GET", "/api/transactions/me", freelancerA)).body.data.length, 2);
    assert.equal((await call("GET", "/api/transactions/me", client2)).body.data.length, 1);
    assert.equal((await call("GET", "/api/transactions/me", freelancerB)).body.data.length, 0);
  });
});

test("income tracking", async (t) => {
  await t.test("freelancer sees the correct income", async () => {
    const r = await call("GET", "/api/transactions/income", freelancerA);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.totalIncome, 1500);
    assert.equal(r.body.data.transactionCount, 2);
    assert.equal(r.body.data.byGig.length, 1);
    assert.equal(r.body.data.byGig[0].income, 1500);
    assert.equal(r.body.data.byMonth.length, 1);
  });
  await t.test("another freelancer sees none of it", async () => {
    const r = await call("GET", "/api/transactions/income", freelancerB);
    assert.equal(r.body.data.totalIncome, 0);
  });
  await t.test("cents arithmetic avoids float drift (0.1 + 0.2)", async () => {
    await fakes.Transaction.create({
      bookingId: new (require("mongoose").Types.ObjectId)(), gigId: new (require("mongoose").Types.ObjectId)(),
      gigTitle: "Tiny", clientId: "9", freelancerId: String(freelancerB.id), amount: 0.1, reference: "R1",
    });
    await fakes.Transaction.create({
      bookingId: new (require("mongoose").Types.ObjectId)(), gigId: new (require("mongoose").Types.ObjectId)(),
      gigTitle: "Tiny", clientId: "9", freelancerId: String(freelancerB.id), amount: 0.2, reference: "R2",
    });
    const r = await call("GET", "/api/transactions/income", freelancerB);
    assert.equal(r.body.data.totalIncome, 0.3);
  });
});

test("deleting a gig keeps financial history", async (t) => {
  await t.test("owner deletes the gig", async () => {
    assert.equal((await call("DELETE", `/api/gigs/${gigId}`, freelancerA)).status, 200);
  });
  await t.test("gig is gone but bookings, transactions and income remain", async () => {
    assert.equal((await call("GET", `/api/gigs/${gigId}`, client1)).status, 404);
    assert.equal(fakes.Booking.store.length, 2);
    const r = await call("GET", "/api/transactions/income", freelancerA);
    assert.equal(r.body.data.totalIncome, 1500);
    assert.equal(r.body.data.byGig[0].title, "Brand logo design");
  });
  await t.test("admin can delete any gig (moderation)", async () => {
    const created = await call("POST", "/api/gigs", freelancerB, goodGig);
    assert.equal((await call("DELETE", `/api/gigs/${created.body.data._id}`, admin)).status, 200);
  });
  await t.test("clients cannot delete gigs -> 403", async () => {
    assert.equal((await call("DELETE", `/api/gigs/${"a".repeat(24)}`, client1)).status, 403);
  });
});

test("Part 2 integration fields (used by the React frontend)", async (t) => {
  let newGigId;
  const daysFromNow = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
 
  await t.test("gig stores deliveryDays, and the owner's name comes from the token", async () => {
    const r = await call("POST", "/api/gigs", freelancerA, { ...goodGig, deliveryDays: 5, freelancerName: "Forged Name" });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.deliveryDays, 5);
    assert.equal(r.body.data.freelancerName, "freda");
    newGigId = r.body.data._id;
  });
  await t.test("deliveryDays outside 1-90, fractional, or a string -> 400", async () => {
    for (const deliveryDays of [0, 91, 2.5, "5"]) {
      assert.equal((await call("POST", "/api/gigs", freelancerA, { ...goodGig, deliveryDays })).status, 400);
    }
  });
  await t.test("booking stores the chosen start date and both names", async () => {
    const r = await call("POST", "/api/bookings", client1, { gigId: newGigId, scheduledDate: daysFromNow(7) });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.booking.scheduledDate, daysFromNow(7));
    assert.equal(r.body.data.booking.clientName, "clive");
    assert.equal(r.body.data.booking.freelancerName, "freda");
  });
  await t.test("start date in the past, impossible, too far ahead or not a date -> 400", async () => {
    for (const scheduledDate of ["2020-01-01", "2027-02-30", daysFromNow(400), "next week"]) {
      assert.equal((await call("POST", "/api/bookings", client1, { gigId: newGigId, scheduledDate })).status, 400);
    }
  });
  await t.test("income includes an 18% tax estimate worked out in cents", async () => {
    const r = await call("GET", "/api/transactions/income", freelancerB); // R0.30 from the cents test above
    assert.equal(r.body.data.taxRate, 0.18);
    assert.equal(r.body.data.estimatedTax, 0.05); // 30c x 18% = 5.4c -> 5c
    assert.equal(r.body.data.netIncome, 0.25);
  });
});
