/**
 * scripts/createAdmin.js (Role 3 - Security)
 *
 * This creates an admin account by talking straight to the database.
 * It does NOT go through the register endpoint, that endpoint only allows
 * "client" or "freelancer" on purpose, so nobody can make themselves an
 * admin just by sending a request.
 *
 * Only someone who already has access to this server and database can run
 * this script. That's what makes it safe, it's not something a stranger
 * on the internet could ever reach.
 *
 * How to use it:
 *   node scripts/createAdmin.js "<name>" "<email>" "<password>"
 */
require("dotenv").config();
const connectDB = require("../config/db");
const { findUserByEmail, createUser } = require("../models/userModel");
const { hashPassword } = require("../utils/password");
const { patterns } = require("../middleware/validators/authValidators");

async function main() {
  const [name, email, password] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.error('Usage: node scripts/createAdmin.js "<name>" "<email>" "<password>"');
    process.exit(1);
  }

  // Same password rule as normal registration. An admin account
  // shouldn't be allowed a weaker password than everyone else.
  if (!patterns.PASSWORD_PATTERN.test(password)) {
    console.error(
      "Password must be 8-72 characters and include an uppercase letter, " +
        "a lowercase letter, a number and a special character."
    );
    process.exit(1);
  }

  await connectDB();

  const existing = await findUserByEmail(email);
  if (existing) {
    console.error(`A user with email ${email} already exists (role: ${existing.role}). Nothing created.`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const admin = await createUser({ name, email, passwordHash, role: "admin" });

  console.log(`Admin account created: ${admin.email} (id: ${admin.id})`);
  console.log("Log in with it the normal way, through POST /api/auth/login.");
  process.exit(0);
}

main().catch((error) => {
  console.error("Failed to create admin account:", error.message);
  process.exit(1);
});