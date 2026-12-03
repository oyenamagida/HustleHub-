import api from "../api";
import { toUserMessage } from "../api/ApiError";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { formatCurrency, formatDate } from "../utils/format";
import Alert from "../components/Alert";

//clients see the bookings they made, freelancers see bookings on their gigs
//The server decides which rows to send, based on the user's token, so a user can
    //never see somebody else's bookings
export default function BookingsPage() {
  const { user } = useAuth();
  const { data: bookings, error, loading } = useApi(() => api.getBookings());
  const isFreelancer = user.role === "freelancer";


  if (loading) return <p>Loading bookings...</p>;
  
  if (error) return <Alert reference={error.reference}>{toUserMessage(error)}</Alert>;


  return (
    <section>
      <h1>{isFreelancer ? "Bookings received" : "My bookings"}</h1>

      {bookings.length === 0 ? (
        <p className="muted">No bookings yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Gig</th>
                <th>{isFreelancer ? "Client" : "Freelancer"}</th>
                <th>Start date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Transaction</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.gigTitle}</td>
                  <td>{isFreelancer ? b.clientName : b.freelancerName}</td>
                  <td>{formatDate(b.scheduledDate)}</td>
                  <td>{formatCurrency(b.amount)}</td>
                  <td>
                    <span className="badge badge-success">{b.status}</span>
                  </td>
                  <td>
                    <code>{b.transactionReference}</code>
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