/**
 * scripts/resetDb.js (Role 3 - testing helper,)
 *
 * Wipes the local MongoDB database so Postman runs start from a
 * clean slate, with no leftover test gigs, bookings or users from
 * earlier runs messing up "exactly N" style test assertions.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const config = require("../config/env");

async function main() {
  await mongoose.connect(config.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.db.dropDatabase();
  console.log("Database wiped. Starting from empty.");
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to reset database:", err.message);
  process.exit(1);
});