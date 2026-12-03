/**
 * Part 3 - Role 3 security tests: token revocation on logout.
 * Run with:  npm test
 *
 * Uses the REAL auth routes, JWT signing, protect() middleware and error
 * handler. Only the user model is faked, so no MongoDB needs to be running
 * (same approach as role2.test.js).
 */
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const crypto = require("crypto");

// In-memory stand-in for models/userModel.js, including tokenVersion
const fakeUsers = [];
const fakeUserModel = {
  async createUser({ name, email, passwordHash, role }) {
    const user = {
      id: crypto.randomBytes(12).toString("hex"),
      name,
      email,
      passwordHash,
      role,
      tokenVersion: 0,
    };
    fakeUsers.push(user);
    return user;
  },
  async findUserById(id) { return fakeUsers.find((u) => u.id === String(id)) || null; },
  async findUserByEmail(email) { return fakeUsers.find((u) => u.email === String(email).toLowerCase()) || null; },
  toSafeUser: (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }),
  isLocked: () => false,
  async recordFailedLogin(user) { return user; },
  async resetFailedLogins() {},
  async revokeTokens(userId) {
    const user = fakeUsers.find((u) => u.id === String(userId));
    if (user) user.tokenVersion += 1;
  },
};
const userModelFile = require.resolve("../models/userModel");
require.cache[userModelFile] = { id: userModelFile, filename: userModelFile, loaded: true, exports: fakeUserModel };

const { createUser, findUserById } = require("../models/userModel");
const { generateToken } = require("../utils/jwt");
const { notFoundHandler, errorHandler } = require("../middleware/errorHandler");

const app = express();
app.set("query parser", "simple");
app.use(express.json({ limit: "10kb" }));
app.use("/api/auth", require("../routes/authRoutes"));
app.use(notFoundHandler);
app.use(errorHandler);

let server, base, alice, bob;

test.before(async () => {
  alice = await createUser({ name: "alice", email: "alice@test.com", passwordHash: "x", role: "client" });
  bob = await createUser({ name: "bob", email: "bob@test.com", passwordHash: "x", role: "freelancer" });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

async function call(method, url, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + url, { method, headers });
  return { status: res.status, body: await res.json() };
}

test("Token revocation on logout", async (t) => {
  const firstToken = generateToken(alice);
  const secondToken = generateToken(alice); // e.g. the same account open on another device

  await t.test("a fresh token works on a protected route", async () => {
    const res = await call("GET", "/api/auth/me", firstToken);
    assert.equal(res.status, 200);
  });

  await t.test("logout without a token is rejected", async () => {
    const res = await call("POST", "/api/auth/logout");
    assert.equal(res.status, 401);
  });

  await t.test("logout succeeds with a valid token", async () => {
    const res = await call("POST", "/api/auth/logout", firstToken);
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  await t.test("the same token is rejected after logout", async () => {
    const res = await call("GET", "/api/auth/me", firstToken);
    assert.equal(res.status, 401);
    assert.match(res.body.message, /Session has ended/);
  });

  await t.test("every other token for that account is rejected too", async () => {
    const res = await call("GET", "/api/auth/me", secondToken);
    assert.equal(res.status, 401);
  });

  await t.test("a token issued after logout works again", async () => {
    const freshUser = await findUserById(alice.id); // tokenVersion is now 1
    const res = await call("GET", "/api/auth/me", generateToken(freshUser));
    assert.equal(res.status, 200);
  });

  await t.test("another user's tokens are not affected", async () => {
    const res = await call("GET", "/api/auth/me", generateToken(bob));
    assert.equal(res.status, 200);
  });
});
