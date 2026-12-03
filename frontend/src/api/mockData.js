//Sample data for our Mock mode. Every record follows docs/API_CONTRACT.md,
// so the pages behave the same when they switch to the real API.

//The mock deliberately stores NO passwords at all. Every mock account
//(including ones we register while testing) signs in with this one demo
// password. It is never used when the app talks to the real backend, which
//  hashes passwords with bcrypt
export const MOCK_PASSWORD = "Demo!2345";

//Flat placeholder rate for the estimated tax figure
export const TAX_RATE = 0.18;

export const seedUsers = [
  { id: "u1", name: "Bob Jefferson", email: "bob@example.com", role: "freelancer", createdAt: "2026-10-01T08:00:00.000Z" },
  { id: "u2", name: "Paul Attredis", email: "paul@example.com", role: "freelancer", createdAt: "2026-10-01T08:05:00.000Z" },
  { id: "u3", name: "Lerato Khumalo", email: "lerato@example.com", role: "client", createdAt: "2026-10-01T08:10:00.000Z" },
];

export const seedGigs = [
  {
    id: "g1",
    title: "Responsive business website",
    description: "A mobile-friendly website of up to five pages, including a contact form.",
    category: "development",
    price: 4500,
    deliveryDays: 7,
    freelancerId: "u1",
    freelancerName: "Bob Jefferson",
    createdAt: "2026-10-01T09:00:00.000Z",
    updatedAt: "2026-10-01T09:00:00.000Z",
  },
  {
    id: "g2",
    title: "Logo and brand identity pack",
    description: "Three logo concepts, two rounds of revisions, and a colour and font guide for your brand.",
    category: "design",
    price: 1800,
    deliveryDays: 5,
    freelancerId: "u2",
    freelancerName: "Paul Attredis",
    createdAt: "2026-10-01T09:10:00.000Z",
    updatedAt: "2026-10-01T09:10:00.000Z",
  },
  {
    id: "g3",
    title: "Grade 12 maths tutoring (4 sessions)",
    description: "Four one-hour online sessions covering algebra, calculus and exam preperation.",
    category: "other",
    price: 1200,
    deliveryDays: 14,
    freelancerId: "u1",
    freelancerName: "Bob Jefferson",
    createdAt: "2026-10-01T09:20:00.000Z",
    updatedAt: "2026-10-01T09:20:00.000Z",
  },
  {
    id: "g4",
    title: "SEO blog articles (3 x 800 words)",
    description: "Three researched, keyword-focused blog posts written for your audience.",
    category: "writing",
    price: 950,
    deliveryDays: 4,
    freelancerId: "u2",
    freelancerName: "Paul Attredis",
    createdAt: "2026-10-01T09:30:00.000Z",
    updatedAt: "2026-10-01T09:30:00.000Z",
  },
];

export const seedBookings = [
  {
    id: "b1",
    gigId: "g1",
    gigTitle: "Responsive business website",
    clientId: "u3",
    clientName: "Lerato Khumalo",
    freelancerId: "u1",
    freelancerName: "Bob Jefferson",
    amount: 4500,
    scheduledDate: "2026-10-20",
    notes: "Please include a gallery page.",
    status: "confirmed",
    transactionReference: "TXN-DEMO0001",
    createdAt: "2026-10-03T10:00:00.000Z",
  },
];

export const seedTransactions = [
  {
    id: "t1",
    reference: "TXN-DEMO0001",
    bookingId: "b1",
    gigTitle: "Responsive business website",
    clientId: "u3",
    freelancerId: "u1",
    amount: 4500,
    status: "completed",
    createdAt: "2026-10-03T10:00:00.000Z",
  },
];
