/**
 * MongoDB connection (Part 2 - Role 2)
 *
 * sanitizeFilter: Mongoose wraps any operator object found inside a query
 * filter (e.g. {"$ne": null}) in $eq, so it is matched literally instead of
 * being executed. This is a second layer of NoSQL-injection protection behind
 * our input validators.
 *
 * The connection string can contain credentials, so it is never logged.
 */
const mongoose = require("mongoose");
const config = require("./env");

mongoose.set("sanitizeFilter", true);

async function connectDB() {
  await mongoose.connect(config.MONGO_URI, {
    serverSelectionTimeoutMS: 5000, // fail fast with a clear message
  });
  console.log("MongoDB connected");
}

module.exports = connectDB;
