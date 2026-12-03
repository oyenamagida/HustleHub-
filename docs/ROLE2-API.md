# Part 2 - Role 2: Gigs, Bookings & Transactions API

This is the contract for the marketplace endpoints. All routes need a JWT:

```
Authorization: Bearer <token from POST /api/auth/login>
```

Base URL (local): `https://localhost:5000`

## Response shapes

Success:
```json
{ "success": true, "message": "Gig created successfully.", "data": { } }
```

Validation error (400) - lists the field and a safe message, never the submitted value:
```json
{ "success": false, "message": "Validation failed.",
  "errors": [{ "field": "price", "message": "Price must be a number between 0.01 and 1,000,000." }] }
```

Any other error (401/403/404/500...) - includes a `reference` id that matches a line in the server log:
```json
{ "success": false, "message": "You can only modify your own gigs.", "reference": "a1b2c3d4e5f6" }
```

## Endpoints

| Method | Endpoint | Who can call it | What it does |
|---|---|---|---|
| GET | `/api/gigs/categories` | any logged-in user | List of allowed categories (for dropdowns) |
| GET | `/api/gigs` | any logged-in user | Browse active gigs. Query: `page`, `limit` (max 50), `category` |
| GET | `/api/gigs/mine` | freelancer | The caller's own gigs (including inactive) |
| GET | `/api/gigs/:id` | any logged-in user | One gig (inactive gigs only visible to the owner) |
| POST | `/api/gigs` | freelancer | Create a gig |
| PUT | `/api/gigs/:id` | freelancer (owner only) | Update a gig (send only the fields to change) |
| DELETE | `/api/gigs/:id` | freelancer (owner only) or admin | Delete a gig |
| POST | `/api/bookings` | client | Book a gig; creates the transaction too |
| GET | `/api/bookings/me` | client or freelancer | Client: bookings made. Freelancer: bookings on their gigs |
| GET | `/api/bookings/:id` | client/freelancer involved, or admin | One booking (others get 404) |
| GET | `/api/transactions/me` | client or freelancer | Client: payments made. Freelancer: payments received |
| GET | `/api/transactions/income` | freelancer | Total income + breakdown by gig and by month |

## Request bodies

**POST /api/gigs** (PUT accepts the same fields, all optional, plus `isActive`)
```json
{
  "title": "Logo design",
  "description": "I will design a clean, modern logo for your brand.",
  "price": 500,
  "category": "design",
  "deliveryDays": 5
}
```
- `title`: 3-100 chars. `description`: 10-1000 chars. Neither may contain `<` or `>`.
- `price`: a JSON **number** (not a string), 0.01 - 1,000,000.
- `category`: optional, one of `design, development, writing, marketing, video, audio, consulting, other` (default `other`).
- `deliveryDays`: optional whole number, 1-90 (default `7`).
- `isActive`: optional boolean (PUT only) - set `false` to hide a gig from browsing.
- Every gig in a response also has `freelancerName`, taken from the verified token when the gig was created (never from the body).

**POST /api/bookings**
```json
{ "gigId": "665f1c2e9b1e8a0012345678", "scheduledDate": "2026-11-20", "notes": "Please use blue tones." }
```
- `gigId`: required, 24-character id. `notes`: optional, max 500 chars, no `<` or `>`.
- `scheduledDate`: optional `YYYY-MM-DD`, from today up to one year ahead.
- The price, freelancer and gig title are **always taken from the gig on the server** - anything the client sends for those is ignored.

## Example: booking response (201)
```json
{
  "success": true,
  "message": "Booking confirmed (simulated payment).",
  "data": {
    "booking": {
      "_id": "...", "gigId": "...", "gigTitle": "Logo design",
      "clientId": "...", "freelancerId": "...", "priceAtBooking": 500,
      "status": "confirmed", "notes": "Please use blue tones.",
      "scheduledDate": "2026-11-20", "clientName": "Clara Client", "freelancerName": "Bob Jefferson"
    },
    "transaction": {
      "_id": "...", "bookingId": "...", "gigId": "...", "gigTitle": "Logo design",
      "clientId": "...", "freelancerId": "...", "amount": 500, "currency": "ZAR",
      "status": "completed", "reference": "SIM-9F3A1C0B22D4E7A1"
    }
  }
}
```

## Example: income response (200)
```json
{
  "success": true,
  "data": {
    "currency": "ZAR",
    "totalIncome": 1500,
    "transactionCount": 3,
    "taxRate": 0.18,
    "estimatedTax": 270,
    "netIncome": 1230,
    "byGig":   [{ "gigId": "...", "title": "Logo design", "income": 1500, "count": 3 }],
    "byMonth": [{ "year": 2026, "month": 10, "income": 1500, "count": 3 }]
  }
}
```
`taxRate` is a flat placeholder (18%), worked out in cents like the total. `byGig` and `byMonth` are ready for Part 3 income charts and a bracket-based tax calculation.

## Security summary (for the README)

| Threat | Protection |
|---|---|
| Unauthenticated access | `protect` (JWT) on every route |
| Wrong role | `authorise(...)` per route (clients can't create gigs, freelancers can't book, only freelancers see income) |
| Editing/deleting someone else's gig | Owner check on PUT/DELETE -> 403 |
| Reading someone else's booking | Participant check -> 404 (doesn't reveal it exists) |
| Mass assignment (setting `freelancerId`, `status`...) | Only whitelisted fields are copied from the body; owner always comes from the token |
| Price tampering | Price read from the gig on the server |
| NoSQL injection | Type checks in validators + Mongoose `sanitizeFilter` + the `simple` query parser |
| Stored XSS | `<` and `>` rejected in free-text fields (allow-list validation); CSP/React escaping is the second layer |
| Information leakage | Static error messages, no echoing of input, global error handler with reference ids |
| Float errors in money | Income summed in whole cents |

## Notes for the team

- **Role 1 (frontend):** ids are strings, `price` must be sent as a number, and validation errors come back as `errors: [{ field, message }]` so you can show them next to the matching input.
- **Role 3:** add a booking rate limiter (see the TODO in `routes/bookingRoutes.js`). Gig/booking/transaction endpoints are already covered by the global limiter.
- **Users still live in memory (Part 1).** Gigs, bookings and transactions store user ids as strings, so they work now and keep working when users move to MongoDB. Note that restarting the server clears the in-memory users, so existing tokens stop working after a restart.
- **Running:** copy `.env.example` to `.env`, make sure MongoDB is running (or set `MONGO_URI` to an Atlas string), then `npm install` and `npm start`. Run the tests with `npm test` (no database needed).
