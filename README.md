# HustleHub+

HustleHub+ is a secure freelance marketplace. Freelancers list their services as "gigs" and clients browse and book them. The platform also records the resulting transactions, tracks income and shows an estimated tax amount. The system handles login credentials, transaction records and income data, so security is treated as a core requirement from the first line of code, not an afterthought.

This version adds the **estimated tax figure and income charts** to the freelancer dashboard and runs the whole stack in **Docker containers**. It builds on **Part 2 (Secure Stack)**, a full MERN application: a **Node.js + Express** API, a **MongoDB** database and a **React** frontend.

## Table of contents

1. [What changed in the final part](#what-changed-in-the-final-part)
2. [What changed in Part 2](#what-changed-in-part-2)
3. [Intended users](#intended-users)
4. [Features](#features)
5. [Architecture and request flow](#architecture-and-request-flow)
6. [Project structure](#project-structure)
7. [API endpoints](#api-endpoints)
8. [Tax estimation](#tax-estimation)
9. [Setup and running](#setup-and-running)
10. [Security decisions](#security-decisions)
11. [Testing](#testing)
12. [Known limitations](#known-limitations)
13. [Demonstration videos](#demonstration-videos)
14. [References](#references)

---

## What changed in the final part

| Area | What changed |
|---|---|
| Tax | The income endpoint now returns a flat 18% **estimated tax** and the **income after tax** (see [Tax estimation](#tax-estimation)) |
| Dashboard | Freelancers see the tax figures and two **charts**: income by month, and how income splits into tax and income after tax |
| Deployment | The whole stack runs in **Docker** with Docker Compose: an nginx client container, the API and MongoDB (see [Running with Docker](#running-with-docker)) |
| Testing | Four new frontend tests for the charts (54 frontend tests in total) |
| Security features | **Account lockout** after 5 wrong passwords, and **token revocation** (logging out makes every token the user has stop working) |
| Logging | Security and payment events logged with Winston to the console, a file and **Better Stack** (cloud) |
| Security testing | 8 new backend tests (60 in total), and the Postman/Newman suite runs in **GitHub Actions** on every push |

---

## What changed in Part 2

| Area | Part 1 | Part 2 |
|---|---|---|
| User storage | In-memory array (lost on every restart) | **MongoDB** `users` collection; accounts persist |
| Marketplace | None | **Gigs, bookings and transactions** (new collections, controllers, routes) |
| Access control | JWT on `/api/auth/me` only | **Role-based access control** (client / freelancer / admin) and **ownership checks** on every marketplace route |
| Rate limiting | Auth + global limiters | Auth + global + **booking** limiter |
| Frontend | None | **React** frontend |
| Testing | Postman (Part 1 collection) | Postman + **Newman**, **46 automated backend tests**, frontend tests |
| Fixes | | `query parser` setting moved before the first `app.use()` so it takes effect (see [NoSQL injection](#nosql-injection-and-query-safety)) |

---

## Intended users

HustleHub+ is built for three kinds of user:

- **Clients** browse the available gigs and book the freelancers they want to work with.
- **Freelancers** list their own gigs, see the bookings made on them, and rely on the platform to track the income those bookings bring in and to estimate the tax owed on it.
- **Admins** manage the platform. Admins can remove any gig (moderation) and view any booking.

Registration only accepts the `client` and `freelancer` roles. A user cannot give themselves the admin role by adding it to a registration request. Admin accounts are created with a seed script (see [Setup and running](#setup-and-running)).

---

## Features

| For | Feature |
|---|---|
| Everyone | Register and log in with a hashed password; receive a signed JWT; view own profile (`/api/auth/me`) |
| Freelancers | Create, update, deactivate and delete **their own** gigs; view bookings made on their gigs; view payments received; view an **income summary** (total, per gig, per month), an **estimated tax** figure and **charts** of their income |
| Clients | Browse active gigs with pagination and category filter; view a gig; **book a gig** (simulated payment); view their own bookings and payments |
| Admins | Delete any gig; view any booking |
| Platform | Input validation and sanitisation on every endpoint, rate limiting, security headers, HTTPS, controlled error responses, runs in Docker containers |

Payments are **simulated**: every booking immediately creates a completed transaction with a generated reference (`SIM-...`). No payment gateway is involved.

---

## Architecture and request flow

The diagram shows HustleHub+ as a full MERN application split into three boundaries: the **client side** (React), the **server side** (Node.js and Express, including the security middleware, routes, controllers and authentication layer) and the **data layer** (MongoDB). The client and server boundaries are separated by an HTTPS connection, so every request and response is encrypted in transit.

<img width="1280" height="719" alt="MERN architecture diagram " src="https://github.com/user-attachments/assets/8c2c6568-4508-4811-afde-09d1768c23d5" />

### Request flow in Docker

When the stack runs in Docker (see [Running with Docker](#running-with-docker)), the browser does not talk to the API directly:

```text
Browser --HTTPS (8443)--> nginx (client container) --HTTPS--> API container --> MongoDB container
```

nginx serves the React app and forwards every `/api/` request to the API. Because the page and the API share one origin, the frontend calls the relative path `/api` and no CORS configuration is needed. Only the nginx port is published to the host; the API and MongoDB can be reached only from inside the Docker network.

### How a request travels through the API

Every request passes through the same pipeline: Helmet security headers, the global rate limiter, the 10 KB JSON body limit, then the route. Inside a route the order is always **authenticate → authorise → validate → controller**, so a request is rejected as early (and as cheaply) as possible.

**Logging in**

1. The client sends `POST /api/auth/login` over HTTPS.
2. The auth rate limiter (10 attempts per 15 minutes per IP) runs.
3. `loginRules` and `validate` check the body against an allow-list. Invalid input returns `400` with a static message.
4. The controller looks the user up by email in MongoDB and runs `bcrypt.compare`. If the email is unknown it runs a dummy comparison so the response takes the same time.
5. On success the server signs a JWT (HS256, with the user's `id` and `role`, an expiry, issuer and audience) and returns it with a safe copy of the user (no password hash).
6. The client sends the token as `Authorization: Bearer <token>` on every later request.

**Booking a gig**

1. The client sends `POST /api/bookings` with `{ "gigId": "..." }` and its token.
2. `protect` verifies the token's signature, expiry, algorithm, issuer and audience, then loads the user from MongoDB. A valid token for a deleted account is rejected.
3. `authorise("client")` allows only clients.
4. `createBookingRules` and `validate` check the body.
5. The controller loads the gig (404 if missing or inactive). The **price, freelancer and title are always taken from the gig**, never from the request. It creates the booking, then the transaction. If the transaction fails, the booking is removed again so a booking never exists without its payment record.
6. The server responds `201` with both records. The freelancer's income summary now includes the new transaction.

Any error, at any step, is passed to the global error handler. It logs the full detail (including the stack trace) on the server only, and sends the client a generic message plus a random reference ID.

---

## Project structure

```text
.
├── config/              db.js, env.js (settings and MongoDB connection)
├── controllers/         auth, gig, booking and transaction logic (the tax estimate lives here)
├── docs/                ROLE2-API.md (API contract)
├── frontend/            React app (Vite)
│   ├── Dockerfile       builds the app, serves it with nginx
│   ├── .dockerignore
│   ├── nginx.conf       HTTPS, security headers, /api proxy to the API
│   └── src/
│       ├── api/         real (httpApi) and mock API clients
│       ├── components/  includes IncomeChart.jsx (the dashboard charts)
│       ├── pages/       DashboardPage.jsx and the other pages
│       └── tests/       Vitest tests, including IncomeChart.test.jsx
├── middleware/  models/  postman/  routes/  scripts/  tests/  utils/
├── Dockerfile           API image (also holds the one-off certificate stage)
├── .dockerignore
├── docker-compose.yml   runs client, api, mongo and certs together
├── .env.example         local settings template
├── .env.docker.example  Docker settings template (copy to .env.docker)
├── server.js  package.json  README.md
```

`.env`, `.env.docker` and `ssl/` are never committed (they are in `.gitignore`).

---

## API endpoints

All routes except the health check, register and login require `Authorization: Bearer <token>`. The full request and response contract, with examples, is in [`docs/ROLE2-API.md`](docs/ROLE2-API.md).

### Authentication

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/` | Public | Health check |
| POST | `/api/auth/register` | Public, rate-limited | Rejects duplicate emails, weak passwords, invalid input |
| POST | `/api/auth/login` | Public, rate-limited | Returns a signed JWT |
| GET | `/api/auth/me` | Any logged-in user | Returns the authenticated user |
| POST | `/api/auth/logout` | Any logged-in user | Revokes every token the user has |

### Gigs

| Method | Endpoint | Who can call it | Notes |
|---|---|---|---|
| GET | `/api/gigs/categories` | Any logged-in user | Allowed categories, for dropdowns |
| GET | `/api/gigs` | Any logged-in user | Active gigs. Query: `page`, `limit` (max 50), `category` |
| GET | `/api/gigs/mine` | Freelancer | The caller's own gigs, including inactive |
| GET | `/api/gigs/:id` | Any logged-in user | Inactive gigs are visible only to their owner |
| POST | `/api/gigs` | Freelancer | Create a gig |
| PUT | `/api/gigs/:id` | Freelancer (owner only) | Send only the fields to change |
| DELETE | `/api/gigs/:id` | Freelancer (owner only) or admin | Past bookings and transactions are kept |

### Bookings

| Method | Endpoint | Who can call it | Notes |
|---|---|---|---|
| POST | `/api/bookings` | Client | Books a gig and creates the transaction |
| GET | `/api/bookings/me` | Client or freelancer | Client: bookings made. Freelancer: bookings on their gigs |
| GET | `/api/bookings/:id` | The client or freelancer involved, or an admin | Anyone else gets `404` |

### Transactions and income

| Method | Endpoint | Who can call it | Notes |
|---|---|---|---|
| GET | `/api/transactions/me` | Client or freelancer | Client: payments made. Freelancer: payments received |
| GET | `/api/transactions/income` | Freelancer | Total income, estimated tax, income after tax, plus breakdown by gig and by month |

The income endpoint is the data source for the tax estimate and the dashboard charts (see [Tax estimation](#tax-estimation)).

### Response formats

```json
{ "success": true, "message": "Gig created successfully.", "data": { } }
```

Validation errors list the field and a safe message, and never echo the submitted value:

```json
{ "success": false, "message": "Validation failed.",
  "errors": [{ "field": "price", "message": "Price must be a number between 0.01 and 1,000,000." }] }
```

All other errors return a short message and a `reference` ID that matches a line in the server log.

---

## Tax estimation

HustleHub+ shows each freelancer an **estimate** of the tax on their income. It is an estimate only and is not tax advice.

### The rule

```text
estimatedTax = round(totalIncomeInCents × 0.18)    (the result is in cents)
netIncome    = totalIncome − estimatedTax
```

- The rate is a flat **18%** (`TAX_RATE` in `controllers/transactionController.js`).
- Only the freelancer's own **completed** transactions are counted. The freelancer's id comes from the verified token, never from the request.
- Amounts are added up as whole cents (integers), the tax is rounded **once** to the nearest cent, and the net income is the total minus that rounded tax. The tax and net income therefore always add up to the total exactly.
- The frontend mock API (`frontend/src/api/mockData.js`) has its own copy of the rate. It is used only for the demo mode (`VITE_USE_MOCK=true`) and the frontend tests.

### Worked example

| Step | Calculation | Result |
|---|---|---|
| Total income | R 4,500.00 = 450,000 cents | R 4,500.00 |
| Estimated tax (18%) | 450,000 × 0.18 = 81,000 cents | R 810.00 |
| Income after tax | 450,000 − 81,000 = 369,000 cents | R 3,690.00 |

An example that needs rounding: R 100.05 is 10,005 cents, and 10,005 × 0.18 = 1,800.9, which rounds to 1,801 cents. The tax is R 18.01 and the income after tax is R 82.04.

### What the API returns

`GET /api/transactions/income` returns these fields (freelancers only):

| Field | Meaning |
|---|---|
| `currency` | Always `ZAR` |
| `totalIncome` | Sum of completed transactions |
| `transactionCount` | Number of completed transactions |
| `taxRate` | `0.18` |
| `estimatedTax` | Rounded tax, as above |
| `netIncome` | `totalIncome − estimatedTax` |
| `byGig` | Income and count per gig |
| `byMonth` | Income and count per month, oldest first; months with no income are left out |

### What the dashboard shows

The freelancer dashboard shows four figures (total income, paid bookings, estimated tax and estimated income after tax) and two charts:

- **Income by month:** one bar per month with income (the latest 12), drawn from `byMonth`.
- **Where your income goes:** one bar split into tax and income after tax, with the amounts listed underneath.

Both charts are drawn as SVG by `frontend/src/components/IncomeChart.jsx` with no chart library, which keeps the dependencies small and works with the strict Content Security Policy. A freelancer with no income sees a short message instead of a chart.

### Assumptions and limits

- The 18% rate is a **flat placeholder**. Real income tax is more complicated than one flat rate.
- Only income is considered: there are no deductions, tax thresholds, VAT or provisional tax.
- Treat the figures as a rough guide, not as tax advice.

---

## Setup and running

### Running HustleHub+ from a fresh download

**One-time setup** (project root, in a bash terminal):

```bash
npm install
cd frontend && npm install && cd ..
npm run cert
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The last command prints a random string. Open `.env` and paste it in as the value of `JWT_SECRET`.

Two notes on these steps:

- `npm run cert` creates the HTTPS certificate, which isn't in the repo. Check that `ls ssl` lists both `cert.pem` and `key.pem`, or the HTTPS setup won't work.
- MongoDB must be running for the app (and the admin script below) to work.

**Create an admin account** (optional, needs MongoDB running):

```bash
node scripts/createAdmin.js 'Admin User' 'admin@example.com' 'Str0ng!Admin'
```

**Start the app** (every time, with MongoDB running, in two terminals):

Terminal 1 (project root):

```bash
npm install
npm start
```

Terminal 2 (frontend):

```bash
cd frontend
npm install
npm run dev
```

Open <https://localhost:5173>, accept the certificate warning (**Advanced**, then **Proceed**), and register an account.

**Run the tests** (optional, in a bash terminal):

```bash
npm test                  # backend, 52 tests, no database needed
cd frontend && npm test   # frontend, 54 tests

```

### Running with Docker

Docker runs the whole stack with one command. You do not need Node, MongoDB or openssl installed on your computer for the containers themselves.

| Container | What it does | Reachable from your computer? |
|---|---|---|
| `client` | nginx serves the React app over HTTPS and forwards `/api/` to the API | Yes, **https://localhost:8443** |
| `api` | The Express API (production mode, HTTPS) | No, internal only |
| `mongo` | MongoDB, data kept in a named volume | No, internal only |
| `certs` | Runs once, creates the self-signed certificate, then exits | No |

**Prerequisites:** Docker Desktop (or Docker Engine with Compose v2), **running**. Run every command below from the project root (the folder that contains `docker-compose.yml`).

**One-time setup** (PowerShell):

```powershell
Copy-Item .env.docker.example .env.docker
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Open `.env.docker` and replace `REPLACE_ME` with the printed string, so the line reads `JWT_SECRET=<the string>`. Any random string of at least 32 characters works. If it is missing or too short, the API refuses to start. `.env.docker` is not committed to Git.

**Start the stack:**

```powershell
docker compose up --build -d --wait
docker compose ps
```

The first build downloads the base images and takes a few minutes. When `mongo`, `api` and `client` show `healthy` (`certs` shows as exited, which is correct), open <https://localhost:8443>, accept the certificate warning (**Advanced**, then **Proceed**) and register an account.

**Other commands:**

```powershell
docker compose logs api                  # API log (look for the HTTPS and MongoDB lines)
docker compose down                      # stop; your data is kept
docker compose down -v                   # stop and DELETE the database and certificate
docker compose exec api node scripts/createAdmin.js "Admin User" "admin@example.com" "Str0ng!Admin"
docker compose exec api node scripts/resetDb.js    # deletes the data in the Docker database
```

**Data:** the Docker database is separate from any MongoDB you run locally, so accounts made in local development do not exist in Docker. Its data lives in the `hustlehub-plus_mongo-data` volume and survives `docker compose down`.

**HTTPS and certificates:**

- The `certs` container creates a self-signed certificate the first time the stack starts and keeps it in a Docker volume (valid for 365 days). It is never stored in an image or in Git. `docker compose down -v` removes it and a new one is made next time.
- The browser connects to nginx over HTTPS. The certificate is self-signed, so the browser shows a warning.
- nginx also connects to the API over HTTPS, but it does **not verify** the API's self-signed certificate on this internal hop (`proxy_ssl_verify off` in `frontend/nginx.conf`). This traffic stays inside the private Docker network. A production deployment would use a certificate from a trusted authority and turn verification on.

**Troubleshooting:**

| Problem | Fix |
|---|---|
| `failed to connect to the docker API` | Docker Desktop is not running. Start it and wait for "Engine running" |
| Browser certificate warning | Expected with a self-signed certificate. Choose Advanced, then Proceed |
| Port 8443 already in use | In `docker-compose.yml` change `"8443:8443"` to for example `"9443:8443"`, then open https://localhost:9443 |
| `api` keeps restarting | Run `docker compose logs api`. If it mentions `JWT_SECRET`, fix `.env.docker` and run `docker compose up -d --force-recreate api` |
| `env file .env.docker not found` | Create it with the one-time setup step above |
| `api` or `mongo` slow to become healthy | MongoDB can take up to about 30 seconds on the first start; `api` waits for it |
| "Too many attempts" on login | The login limiter allows 10 failed attempts per 15 minutes. `docker compose restart api` resets it |

**Cloud logging:** 

Create a free Better Stack account, add a Node.js log source, and put its source token and ingesting host in `.env` as `LOGTAIL_SOURCE_TOKEN` and `LOGTAIL_INGESTING_HOST` (with `https://` in front of the host). Without them the API logs to the console and `logs/app.log` only.

---

## Security decisions

### Password hashing

Plain-text passwords are never stored. `password.js` hashes every password with bcrypt using a configurable cost factor (`BCRYPT_SALT_ROUNDS`, default 12). Bcrypt generates a unique salt for each hash, so identical passwords end up with different hashes, which defeats rainbow-table attacks. Even if the database is leaked, an attacker still has to brute-force each hash on its own. On login the password is never compared to the stored value directly: it is checked with `bcrypt.compare`. In MongoDB the `users` collection stores only the hash (`passwordHash`, which starts with `$2b$`).

### Token-based authentication (JWT)

After login the server issues a JSON Web Token signed with a server secret [1]. The client sends it back as `Authorization: Bearer <token>`. This is stateless, so no session store is needed. The payload holds only the user's id and role. A JWT is signed, not encrypted, so anyone holding it can read the payload [1]; keeping it minimal limits what leaks if a token is intercepted. Tokens expire after a set time (`JWT_EXPIRES_IN`). `verifyToken()` accepts only the HS256 algorithm and checks the issuer and audience claims, because an unpinned algorithm is a known way to bypass JWT checks.

`authMiddleware.protect` re-validates the token's signature and expiry on **every** protected request, not only at login. In Part 2 it also loads the user from MongoDB on each request, so a token that belongs to a deleted account is rejected immediately.

### Input validation

Validators (`authValidators.js`, `gigValidators.js`, `bookingValidators.js`) use `express-validator` to check every field against an allow-list: the rules describe exactly what is acceptable and reject everything else. This is safer than trying to block known-bad input, because block-lists are easy to bypass [2]. Validation runs before a request reaches a controller. `validate.js` turns any failure into a `400` response with a static message and never sends the submitted value back to the client, because echoing input is a common way a validation error becomes a reflected cross-site scripting issue.

Part 2 rules include: passwords of 8 to 72 characters with upper case, lower case, digit and special character; gig titles of 3 to 100 characters; descriptions of 10 to 1000 characters; prices that must be a real JSON number between 0.01 and 1,000,000; categories from a fixed list; and ids that must match the 24-character MongoDB id format.

### HTTPS

The API serves traffic over HTTPS using a locally generated SSL certificate. Credentials and tokens therefore cannot be read or changed in transit, for example on public Wi-Fi. An HSTS header (one year, including subdomains) tells browsers to use only HTTPS for this server from then on.

### Preventing privilege escalation

Registration accepts only `role: "client"` or `"freelancer"`. If `"admin"` were allowed, anyone could grant themselves administrator rights by adding one field to a request. Admins are created out-of-band with a seed script.

### Controlled error handling

`errorHandler.js` and `AppError` log the full error detail, including stack traces, on the server only. Each error is tagged with a random reference ID. The client receives only a generic, safe message and that ID, never a stack trace, file path or configuration value. Invalid ids return a clean `400`, so database cast errors are never exposed.

### Timing-attack and account-enumeration defence

`login()` returns the same status and message (`401`, "Invalid email or password.") whether the email is unknown or the password is wrong. It also runs a dummy bcrypt comparison when the email does not exist, so both cases take roughly the same time. Without this, an attacker could use response timing to discover which emails are registered.

### Additional hardening

Rate limiting slows brute-force and credential-stuffing attempts. The whole API allows 200 requests per 15 minutes per IP, and the authentication endpoints allow 10 attempts per 15 minutes. `helmet()` sets protective headers and hides the `X-Powered-By` header [3]. A 10 KB body limit stops memory-exhaustion payloads.

### Part 2 security additions

#### Role-based access control and ownership

Broken access control is a leading cause of data exposure [4], so every marketplace route is protected in two layers:

1. **Role check.** `authorise(...)` allows only the roles listed for a route. Clients cannot create gigs, freelancers cannot book, and only freelancers can read income.
2. **Ownership check.** Even with the right role, a freelancer can only change **their own** gigs (`403` otherwise). A booking can be read only by the client and freelancer involved, or an admin; anyone else gets `404`, so the response does not reveal that the booking exists.

The owner of a new gig always comes from the verified token, never from the request body.

#### Mass assignment and price tampering

If a server copies every field from a request into a database record, an attacker can add fields such as `freelancerId` or `status` and overwrite values they should not control [5]. Controllers therefore copy only a fixed list of fields from the body. A booking's price, freelancer and gig title are read from the gig on the server, so a client cannot choose their own price or redirect payment to another freelancer.

#### NoSQL injection and query safety

MongoDB queries can be attacked by sending operator objects such as `{"$ne": null}` where a plain string is expected [6]. Three layers defend against this:

1. **Type checks in the validators.** Every value must be the right type, so an object where text is expected is rejected with `400`. Query parameters are also required to be single strings.
2. **The `simple` query parser.** Express's default parser turns `?a[b]=1` into a nested object. The `simple` parser keeps it a plain string. This setting must be applied **before the first `app.use()`**, because Express builds its query middleware at that point; in Part 1 it was set too late and had no effect, which is fixed in Part 2.
3. **Mongoose `sanitizeFilter`.** Enabled globally, it wraps operator objects in query filters in `$eq` so they are matched literally [7].

`sanitizeFilter` alone is not relied upon. A reported bypass through the `$nor` operator (CVE-2026-42334) affects only applications that pass raw request bodies into queries and was patched in Mongoose 8.22.1 [8]. This project builds filters from validated, individual fields and uses a patched Mongoose release (`^8.24.5`), so it is not exposed to that issue.

#### Stored markup (XSS)

Free-text fields (gig titles, descriptions, booking notes) reject `<` and `>`, so markup cannot be stored. React also escapes values when rendering, and the Content Security Policy restricts what a page may load, so the controls overlap.

#### Security headers, CSP and CORS

Helmet applies its default header set, including a Content-Security-Policy that limits resources to the same origin, plus HSTS as described above.

#### Rate limiting

| Limiter | Applies to | Limit |
|---|---|---|
| Authentication | Register and login | 10 attempts per 15 minutes per IP |
| Global | Whole API | 200 requests per 15 minutes per IP |

When a limit is exceeded the API responds `429` with a clear message and standard rate-limit headers.

#### Financial integrity

Income is summed in whole cents (integers) so floating-point rounding errors cannot appear in totals. Each booking has exactly one transaction (`bookingId` is unique), and a booking is rolled back if its transaction cannot be saved. Deleting a gig keeps its bookings and transactions, and each stores a snapshot of the gig title and price, so income history stays accurate.

#### Containers and deployment

- The API's strict Content Security Policy only covers API responses, so **nginx sets the security headers for the React app** (a CSP matching the API's strictness, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`).
- The API container runs as the non-root `node` user, in production mode, with production dependencies only. In production mode it refuses to start without HTTPS or without a `JWT_SECRET` of at least 32 characters.
- Secrets are supplied when the container starts (from `.env.docker`), not baked into an image. `.dockerignore` keeps `.env*` and `ssl/` out of the images, and `.gitignore` keeps them out of Git.
- Only nginx's HTTPS port is published to the host. The API and MongoDB are reachable only inside the Docker network.
- Limits: the MongoDB container runs without a username and password (it is not exposed outside the Docker network), and nginx does not verify the API's self-signed certificate on the internal hop (see [Running with Docker](#running-with-docker)).

### Threat summary

| Threat | Protection |
|---|---|
| Stolen or forged token | Signature, expiry, algorithm, issuer and audience checks on every request; user looked up in the database |
| Accessing a route with the wrong role | `authorise` on every route |
| Editing or deleting someone else's gig | Ownership check, `403` |
| Reading someone else's booking | Participant check, `404` |
| Mass assignment | Only whitelisted fields copied from request bodies |
| Price tampering | Price read from the gig on the server |
| NoSQL injection | Type-checked validators, `simple` query parser, `sanitizeFilter` |
| Stored XSS | Markup rejected in free text, React escaping, CSP |
| Brute force | Rate limiting, bcrypt cost factor, uniform login errors |
| Information leakage | Static error messages, reference IDs, no stack traces to clients |
| Traffic interception | HTTPS and HSTS (in Docker: HTTPS between the browser and nginx, and between nginx and the API) |
| Secrets leaking into images or Git | `.dockerignore`, `.gitignore`, secrets supplied at container start |
| Direct access to the API or database | Only the nginx port is published; the API and MongoDB are internal to the Docker network |

### Final part security additions

#### Account lockout

The rate limiter counts failed logins per IP address, so an attacker using many IP addresses can still guess one account's password. Lockout counts failures per account instead. After 5 wrong passwords in a row the account is locked for 15 minutes and login returns `423 Locked`, even with the correct password. A successful login resets the count. Because it counts per account, it still works behind nginx in Docker, where every user shares the proxy's IP address.

#### Token revocation on logout

Before, logging out only deleted the token in the browser, so a copied token kept working until it expired. Now each user has a `tokenVersion` number, and every token carries it in a `tv` claim. `protect` rejects any token whose number does not match (`401`, "Session has ended"). `POST /api/auth/logout` adds 1 to the number, so every token the user has stops working at once. The React app calls it when the user clicks **Log out**.

#### Extra headers

Every API response also sends `Permissions-Policy` (no camera, microphone, location or payment access) and `Referrer-Policy: no-referrer` . These are small, so they are not counted as one of the two features.

#### Why there is no CSRF token

CSRF only works when the browser adds login details by itself, which it does with cookies. HustleHub+ sends the JWT in an `Authorization` header that only our own code adds, so a forged request from another site has no token and gets `401`.

#### Logging and monitoring

`utils/logger.js` uses Winston to log events as JSON to the console, to `logs/app.log`, and to Better Stack in the cloud when its token is set. In Docker the file is skipped because the API runs as a non-root user, and Docker collects the console output instead.

| Event | Level |
|---|---|
| Login succeeded, or failed (wrong password, unknown email) | info, warn |
| Login blocked: account locked | warn |
| Logout: all tokens revoked, and Revoked token rejected | info, warn |
| Booking created, and Transaction created | info |
| Transaction failed, booking rolled back | error |
| Request error (with its reference ID) | error |

Each entry records the user or email, the IP address and the related ids. Passwords, tokens and secrets are never logged.

These logs matter because they show attacks as they happen (many failed logins for one email, then a lockout), show stolen tokens being reused, let every payment be traced by its `SIM-` reference, and let a user's error reference ID be matched to the full error without showing them any internals. The cloud copy is kept even if the server is lost.

---

#### Final security review

How HustleHub+ handles the threats named in the brief, and the test that proves each protection works.

| Threat | Protection | Proven by |
|---|---|---|
| **Injection:** NoSQL operators in the body or query string | Type-checked validators, the `simple` query parser, Mongoose `sanitizeFilter` | Backend and Postman tests sending `{"$ne": ...}` and `?category[$ne]=x` |
| **XSS:** script tags in gigs, notes or names | `<` and `>` rejected, React escaping, strict CSP | "script tag in description", "Notes with markup rejected", "malicious title as plain text", "CSP is locked down" |
| **Authentication:** password guessing | Rate limiter, account lockout, bcrypt | "Account Lockout - 5 wrong passwords locks the account" |
| **Authentication:** finding registered emails | Same message and timing for an unknown email and a wrong password | "Message identical to wrong-password case" |
| **Authentication:** forged or stolen tokens | HS256 only, signature, expiry, issuer and audience checks, token revocation | "Tampered Token", "Same token rejected after logout" |
| **Access control:** wrong role | `authorise(...)` on every route | "client cannot create a gig -> 403" and similar |
| **Access control:** other users' data | Ownership checks (`403`), participant checks (`404`), ids taken from the token | "another freelancer cannot update it", "unrelated users get 404" |
| **Access control:** becoming admin | Registration only accepts client and freelancer | "Register - Invalid (XSS name + admin escalation)" |

All of these run automatically: the backend tests with `npm test`, and the Postman tests in GitHub Actions on every push.

## Testing

### Automated backend tests

```bash
npm test
```

52 tests run with Node's built-in test runner. They use the **real** routes, JWT authentication, validators and error handler; only the database models are replaced by in-memory stand-ins (`tests/helpers/fakeModels.js`), so **no MongoDB needs to be running**. They cover:

- authentication and roles (no token, wrong role for each action)
- validation and injection resistance (string prices, negative prices, operator objects, script tags, unknown categories, malformed ids, bad query parameters)
- gig CRUD and ownership (including mass-assignment attempts)
- bookings creating transactions, with the price taken from the gig and not the request
- who can view bookings and transactions
- income totals, including floating-point safety (0.1 + 0.2)
- gig deletion keeping financial history

### Postman and Newman

- Part 1 collection: `postman/HustleHubPlus-Part1.postman_collection.json` (registration and login, success and failure paths).
- Part 2 collection: `postman/HustleHubPlus-Part2.postman_collection.json` (gigs, bookings, transactions, income and the security failure cases).

Run a collection from the command line with Newman. `--insecure` is needed because the local certificate is self-signed:

```bash
npx newman run postman/HustleHubPlus-Part2.postman_collection.json --insecure

The **Role 3 Security Checks** folder tests the security headers, token revocation, account lockout and the booking rate limiter. The `[ADMIN]` requests need a test admin, so after `npm run db:reset` run `node scripts/createAdmin.js "Test Admin" admin.test@example.com "AdminStr0ng!Pass1"`. For a clean run, run the Part 1 folder, restart the API (this resets the rate limiter), then run the Part 2 folders.

**Security tests in CI:** `.github/workflows/api-tests.yml` does exactly this on every push and pull request, against a fresh MongoDB container. Role checks, validation, rate limiting, lockout and token revocation are re-tested on every change, and the job fails if any test fails.
```

### Frontend tests

```bash
cd frontend && npm test
```

54 tests run with Vitest and Testing Library against the mock API, so no backend is needed. Four of them cover the dashboard charts (`frontend/src/tests/IncomeChart.test.jsx`): a bar per month with month names and amounts, the tax and income-after-tax split, the friendly message when there is no income, and the case where the monthly data is missing.

### Evidence

**Part 1 Postman screenshots**

<img width="1560" height="665" alt="POSTMAN 1 " src="https://github.com/user-attachments/assets/70145f2f-91c8-47ed-b20d-b387c9f3368a" />

<img width="1566" height="776" alt="POSTMAN 2 " src="https://github.com/user-attachments/assets/44362cdd-0ffb-4eb2-9007-9262ea9dc35c" />

<img width="1559" height="788" alt="POST MAN 3 " src="https://github.com/user-attachments/assets/72898952-20d9-40a9-84e9-eb1b4e8db307" />

<img width="1572" height="828" alt="POSTMAN 4 " src="https://github.com/user-attachments/assets/3d71e601-a976-4017-bf74-9c1cf4cf93c1" />

<img width="1577" height="688" alt="POSTMAN 5 " src="https://github.com/user-attachments/assets/5a80a272-37b6-424b-a8e7-5486a5a7691a" />

<img width="1560" height="823" alt="POSTMAN 6 " src="https://github.com/user-attachments/assets/af09907e-adb8-427d-bedf-77798e2c73f5" />

<img width="1561" height="678" alt="POSTMAN 7 " src="https://github.com/user-attachments/assets/48733afe-3e26-410d-b8a7-283cdf1df696" />

<img width="1564" height="708" alt="POST MAN 8 " src="https://github.com/user-attachments/assets/c7ec5c5f-2eeb-4190-86ef-97555833e539" />

<img width="1558" height="825" alt="POSTMAN 9" src="https://github.com/user-attachments/assets/cacc500a-4197-45a2-9305-e113c1389cc4" />

<img width="1566" height="759" alt="POSTMAN 10" src="https://github.com/user-attachments/assets/efe31569-3f21-472c-a1f2-ad3b9e52ea10" />

<img width="1569" height="690" alt="POSTMAN 11 " src="https://github.com/user-attachments/assets/8e307f26-6e50-4a8a-a7c6-5f917691d5cc" />

<img width="1565" height="666" alt="POSTMAN 12 " src="https://github.com/user-attachments/assets/40ebbf16-187c-48c5-805b-cc8671aa722e" />

<img width="1564" height="692" alt="POSTMAN 13 " src="https://github.com/user-attachments/assets/2ad97c19-5261-4469-8114-3163a5a556c9" />

<img width="1565" height="677" alt="POSTMAN 14" src="https://github.com/user-attachments/assets/d46bcc78-aa0b-44af-9f07-2a19ba5bb040" />

<img width="1572" height="828" alt="POSTMAN 4 " src="https://github.com/user-attachments/assets/e3c79e14-b8f3-4b6e-a805-1ec27a7b1198" />

**Part 2 evidence**

**Final part evidence: Docker**

<!-- Rename the files below to match your screenshots in POE SCREENSHOTS/ and delete any you do not have -->

![docker compose ps showing the containers healthy](POE%20SCREENSHOTS/docker-compose-ps.png)

![The freelancer dashboard with the tax figures and charts, running in Docker](POE%20SCREENSHOTS/dashboard-charts.png)

![API log from docker compose logs api](POE%20SCREENSHOTS/docker-api-logs.png)

---

## Known limitations

- Payments are simulated; there is no payment gateway.
- The tax estimate is a flat 18% placeholder on income only (no deductions, thresholds, VAT or provisional tax). It is an estimate, not tax advice.
- Behind nginx the API sees every user as coming from the proxy's address (`trust proxy` is not set), so the in-memory rate limiters share one bucket instead of limiting each user separately.
- In Docker, nginx does not verify the API's self-signed certificate on the internal hop, and the MongoDB container has no authentication (it is not reachable from outside the Docker network).
- The self-signed certificate makes browsers show a warning.
- Tokens are not revoked on logout; they expire after `JWT_EXPIRES_IN`.
- Rate-limit counters are held in memory per server instance, so they reset when the server restarts.
- Deleted gigs are removed permanently (past bookings and transactions are kept).
- - Logout revokes tokens, but a token stolen while its owner is still logged in works until they log out or it expires (one hour).
- Someone who knows a user's email can lock that account for 15 minutes on purpose.

## Part 3 Screenshots:
# 1 - NPM audits
<img width="1576" height="671" alt="npm audit 1" src="https://github.com/user-attachments/assets/2f87862b-c0d7-46dc-8814-d723025ef588" />
Backend npm audit before the fixes: vulnerable production packages, including a high-severity one.


<img width="1567" height="697" alt="npm audit 2_Fixed" src="https://github.com/user-attachments/assets/5f07524a-c718-4deb-8b4f-108f97d02c17" />
Backend npm audit after npm audit fix: 0 vulnerabilities in the production dependencies


<img width="1458" height="871" alt="npm audit_frontend_before" src="https://github.com/user-attachments/assets/c59e55d2-2a3e-44a4-ae6d-9928e085433e" />
Frontend npm audit before the fixes: high-severity advisories in Vite and undici


<img width="841" height="228" alt="npm audit_frontend_after" src="https://github.com/user-attachments/assets/3944841f-8d2b-4f4b-b3a0-99ee2c7d043f" />
Frontend npm audit after upgrading Vite/Vitest and running npm audit fix: no high or critical vulnerabilities left


# 2 ESLint
<img width="1055" height="538" alt="eslint-before" src="https://github.com/user-attachments/assets/dabcb052-6585-4ba9-b606-8bd50b52ec27" />
First ESLint + eslint-plugin-security run on the backend: 8 problems (1 error, 7 warnings)


<img width="582" height="128" alt="eslint-after" src="https://github.com/user-attachments/assets/3b0c2980-e07e-4fda-9bb0-5c40a582b6e6" />
Backend ESLint after the fixes: no problems


<img width="688" height="343" alt="eslint-before-frontend" src="https://github.com/user-attachments/assets/066086dd-090a-47d4-8ba2-3f147cee1843" />
First ESLint + security run on the frontend: 4 warnings


<img width="645" height="176" alt="eslint-after-frontend" src="https://github.com/user-attachments/assets/17aa3df1-f1fd-4210-804f-7719ff1d0c9e" />
Frontend ESLint after the fixes: no problems


# 3 GitHub Action pipeline and Docker Smoke tests
<img width="1891" height="961" alt="GitHubActions pipeline" src="https://github.com/user-attachments/assets/f0ea04c3-0c87-4d6d-96e3-4175869a49f8" />
The GitHub Actions CI run with every job passing


<img width="1882" height="1037" alt="Docker smoke test 1" src="https://github.com/user-attachments/assets/cf7841a1-3803-469a-879e-24a88fd91bd4" />
The Docker job building and starting the containers with Docker Compose in the pipeline


<img width="1912" height="1029" alt="Docker smoke test pass" src="https://github.com/user-attachments/assets/c710e784-e4b9-4f0d-9f5f-326cc6d6a88c" />
The smoke test passing against the running containers (all checks passed)


<img width="1900" height="1027" alt="Demo fail_CIPipeline failing" src="https://github.com/user-attachments/assets/e6060596-b77f-432a-aab6-51fc63e2a1d6" />
The deliberate failure demo: a wrong tax rate on a throwaway branch made the backend tests fail, the run failed, and the Docker job was skipped

<img width="1910" height="1020" alt="Screenshot 2026-11-09 180339" src="https://github.com/user-attachments/assets/7af70208-aa35-4d28-8225-9a5970517fd3" />  - Better Stack receiving booking, transaction and error events from the API in real time.

<img width="1917" height="1013" alt="Screenshot 2026-11-09 180406" src="https://github.com/user-attachments/assets/31bf786c-776e-4fda-8e78-977b95e02fe7" />  - Token revocation and account lockout in the cloud logs: a logout revokes the token, the old token is then rejected, and repeated wrong passwords lock the account.


---

## Demonstration videos

- **Part 1:** <https://youtu.be/qJfPYwF8JcA?si=1tvonmVkgVdbJGNG>

- **Part 2:** <https://youtu.be/1oaR1Tvhlts>

- **Part 3:** <https://youtu.be/QVagqziwtdo>
---

## References

[1] M. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)," RFC 7519, Internet Engineering Task Force, May 2015. [Online]. Available: https://www.rfc-editor.org/rfc/rfc7519. [Accessed: 7-Sep-2026].

[2] OWASP Foundation, "Input Validation Cheat Sheet," OWASP Cheat Sheet Series, 2024. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html. [Accessed: 7-Sep-2026].

[3] "helmet," npm, 2025. [Online]. Available: https://www.npmjs.com/package/helmet. [Accessed: 7-Sep-2026].

[4] OWASP Foundation, "Authorization Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html. [Accessed: 12-Oct-2026].

[5] OWASP Foundation, "Mass Assignment Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html. [Accessed: 12-Oct-2026].

[6] OWASP Foundation, "NoSQL Security Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html. [Accessed: 12-Oct-2026].

[7] "Mongoose API documentation," Mongoose. [Online]. Available: https://mongoosejs.com/docs/api/mongoose.html. [Accessed: 12-Oct-2026].

[8] GitLab, "CVE-2026-42334: Mongoose's Improper Sanitization of $nor in sanitizeFilter May Allow NoSQL Injection," GitLab Advisory Database, May 2026. [Online]. Available: https://advisories.gitlab.com/npm/mongoose/CVE-2026-42334/. [Accessed: 12-Oct-2026].
