/**
 * transactionController.js (Part 2 - Role 2)
 * -----------------------------------------------------------------------
 * Transaction history, and income tracking for freelancers.
 * getIncomeSummary is the data source for the Part 3 tax estimate and
 * dashboard charts.
 *
 * Income is summed in whole cents (integers) so floating point rounding
 * errors can't creep into financial totals.
 * -----------------------------------------------------------------------
 */
const Transaction = require("../models/Transaction");
const TAX_RATE = 0.18;

const toCents = (amount) => Math.round(amount * 100);
const fromCents = (cents) => cents / 100;


/**
 * GET /api/transactions/me  (client or freelancer)
 * Client -> payments they made.  Freelancer -> payments they received.
 */
async function getMyTransactions(req, res, next) {
  try {
    const filter =
      req.user.role === "client"
        ? { clientId: String(req.user.id) }
        : { freelancerId: String(req.user.id) };

    const transactions = await Transaction.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: transactions });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/transactions/income  (freelancer)
 * Only ever the caller's own income (the id comes from the verified token).
 */
async function getIncomeSummary(req, res, next) {
  try {
    const transactions = await Transaction.find({
      freelancerId: String(req.user.id),
      status: "completed",
    })
      .select("amount gigId gigTitle createdAt")
      .lean();

    let totalCents = 0;
    const byGig = new Map();
    const byMonth = new Map();

    for (const tx of transactions) {
      const cents = toCents(tx.amount);
      totalCents += cents;

      const gigKey = String(tx.gigId);
      const gigEntry = byGig.get(gigKey) || {
        gigId: gigKey,
        title: tx.gigTitle,
        cents: 0,
        count: 0,
      };
      gigEntry.cents += cents;
      gigEntry.count += 1;
      byGig.set(gigKey, gigEntry);

      const date = new Date(tx.createdAt);
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() + 1;
      const monthKey = `${year}-${String(month).padStart(2, "0")}`;
      const monthEntry = byMonth.get(monthKey) || { year, month, cents: 0, count: 0 };
      monthEntry.cents += cents;
      monthEntry.count += 1;
      byMonth.set(monthKey, monthEntry);
    }

    return res.status(200).json({
      success: true,
      data: {
        currency: "ZAR",
        totalIncome: fromCents(totalCents),
        transactionCount: transactions.length,

        taxRate: TAX_RATE,
        estimatedTax: fromCents(Math.round(totalCents * TAX_RATE)),
        netIncome: fromCents(totalCents - Math.round(totalCents * TAX_RATE)),

        byGig: [...byGig.values()]
          .sort((a, b) => b.cents - a.cents)
          .map(({ gigId, title, cents, count }) => ({
            gigId,
            title,
            income: fromCents(cents),
            count,
          })),
        byMonth: [...byMonth.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([, { year, month, cents, count }]) => ({
            year,
            month,
            income: fromCents(cents),
            count,
          })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getMyTransactions, getIncomeSummary };
