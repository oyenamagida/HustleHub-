import { Link } from "react-router-dom";
import api from "../api";
import { toUserMessage } from "../api/ApiError";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { formatCurrency, formatDate } from "../utils/format";
import { categoryLabel } from "../utils/validators";
import Alert from "../components/Alert";
import IncomeChart from "../components/IncomeChart";

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}


//Freelancer only page, income, estimated tax, their gigs and payments received are displayed heer
export default function DashboardPage() {
  const { user } = useAuth();

  //Load all three
  const { data, error, loading } = useApi(() =>
    Promise.all([api.getIncomeSummary(), api.getTransactions(), api.getMyGigs()])
  );

  if (loading) return <p>Loading dashboard...</p>;

  if (error) return <Alert reference={error.reference}>{toUserMessage(error)}</Alert>;

  const [summary, transactions, gigs] = data;

  return (
    <section>
      <h1>Welcome back, {user.name}</h1>

      <div className="stats">
        <Stat label="Total income" value={formatCurrency(summary.totalIncome)} />
        <Stat label="Paid bookings" value={summary.bookingCount} />
        <Stat
          label={`Estimated tax (${Math.round(summary.taxRate * 100)}%)`}
          value={formatCurrency(summary.estimatedTax)}
        />
        <Stat label="Estimated income after tax" value={formatCurrency(summary.netIncome)} />
      </div>
      <p className="muted small">
        Tax is a rough estimate.
      </p>

 <IncomeChart
        byMonth={summary.byMonth}
        totalIncome={summary.totalIncome}
        estimatedTax={summary.estimatedTax}
        netIncome={summary.netIncome}
      />

      <div className="section-header">
        <h2>My gigs</h2>
        <Link className="btn" to="/gigs/new">
          + New gig
        </Link>
      </div>
      {gigs.length === 0 ? (
        <p className="muted">You have not listed any gigs yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {gigs.map((gig) => (
                <tr key={gig.id}>
                  <td>{gig.title}</td>
                  <td>{categoryLabel(gig.category)}</td>
                  <td>{formatCurrency(gig.price)}</td>
                  <td className="row-links">
                    <Link to={`/gigs/${gig.id}`}>View</Link>
                    <Link to={`/gigs/${gig.id}/edit`}>Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Payments received</h2>
      {transactions.length === 0 ? (
        <p className="muted">No payments yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Gig</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>
                    <code>{t.reference}</code>
                  </td>
                  <td>{t.gigTitle}</td>
                  <td>{formatDate(t.createdAt)}</td>
                  <td>{formatCurrency(t.amount)}</td>
                  <td>
                    <span className="badge badge-success">{t.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}


