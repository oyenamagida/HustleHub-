/**
 * HustleHub+ Backend — Entry point
 *
 * Role 2 scope: basic Express app setup + route mounting.
 *
 * Role 3: 
 * Now done over HTTPS using a locally generated SSL certificate
 * Has a JSON body size limiter to prevent a hacker depleting the server memory
 * Rate limiting
 * Error handling that doesn't leak internal data
 */
const fs = require("fs");
const path = require("path");
const https = require("https");
const http = require("http");
const express = require("express");
const helmet = require("helmet");
const authRoutes = require("./routes/authRoutes");
const gigRoutes = require("./routes/gigRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const connectDB = require("./config/db");

const config = require("./config/env");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { globalLimiter } = require("./middleware/rateLimiter");

const app = express();
//const PORT = process.env.PORT || 5000;

//rejects nested/prototype-polluting query strings.
//Must be set BEFORE the first app.use(): Express builds its query middleware on
//the first use, so setting this later has no effect (fixed in Part 2).
app.set("query parser", "simple");

// added security headers:
// helmet sets a bundle of defensive response headers, so that the stack is not
// viewable to attackers looking for known Express vulnerabilities
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        scriptSrc: ["'none'"],
        styleSrc: ["'none'"],
        imgSrc: ["'none'"],
        connectSrc: ["'none'"],
        fontSrc: ["'none'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
  })
);

// HSTS tells browsers to refuse plain HTTP to this origin for the next year
app.use(
  helmet.hsts({
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  })
);

app.use((req, res, next) => {
  res.setHeader(
    "Permissions-Policy",
    "geolocation=(), camera=(), microphone=(), payment=()"
  );
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});


//Core middleware, added a 10kb limit to prevent the attacker from exausting the server's memory
app.use(express.json({ limit: "10kb" })); // parse JSON request bodies

app.disable("x-powered-by");

// our rate limiter
app.use(globalLimiter);

//Health check route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HustleHub+ API is running.",
  });
});

// Route mounting 
app.use("/api/auth", authRoutes);
app.use("/api/gigs", gigRoutes); // Part 2 (Role 2)
app.use("/api/bookings", bookingRoutes); // Part 2 (Role 2)
app.use("/api/transactions", transactionRoutes); // Part 2 (Role 2)

//404 handler for unknown routes
app.use(notFoundHandler);

//Global error handler
app.use(errorHandler);

//The HTTPS server
//Load the local SSL key pair
 //Returns null if the files are absent, so that we get a clear
 //reason instead of an unhandled crash.

 // ESLint's security plugin flags fs calls with a variable path. These paths come
// from our own config (SSL_KEY_PATH / SSL_CERT_PATH), never from a request.
/* eslint-disable security/detect-non-literal-fs-filename -- paths come from server config, not user input */

function loadSslCredentials() {
  const keyPath = path.resolve(__dirname, config.SSL_KEY_PATH);
  const certPath = path.resolve(__dirname, config.SSL_CERT_PATH);

  if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
    return null;
  }

  return {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  };
}
/* eslint-enable security/detect-non-literal-fs-filename */

function startServer() {
  const credentials = loadSslCredentials();

  if (credentials) {
    https.createServer(credentials, app).listen(config.PORT, () => {
      console.log(
        `HustleHub+ API running over HTTPS on https://localhost:${config.PORT}` //lets us know its running
      );
      console.log(`Environment: ${config.NODE_ENV}`);
    });
    return;
  }

  //if is for no certificate present
  if (config.isProduction) {
    console.error(
      "Error: SSL certificate not found. Refusing to serve production traffic over plain HTTP."
    );
    process.exit(1);
  }

  console.warn(
    "\n[server] WARNING: SSL certificate not found, falling back to HTTP.\n" +
      "         Generate a local certificate first:  npm run cert\n" +
      "         (see the README, 'HTTPS configuration' section)\n"
  );//just more instruction for us and lecturer as a reminder

  http.createServer(app).listen(config.PORT, () => {
    console.log(`HustleHub+ API running on http://localhost:${config.PORT}`);
  });
}

//Part 2 (Role 2): connect to MongoDB first, so we never accept requests we can't serve
async function bootstrap() {
  try {
    await connectDB();
  } catch (error) {
    console.error(
      "[server] Could not connect to MongoDB: " + error.message + "\n" +
        "         Start MongoDB locally, or set MONGO_URI in your .env file (see .env.example)."
    );
    process.exit(1);
  }
  startServer();
}

bootstrap();

module.exports = app; // exported for automated testing in Part 3
