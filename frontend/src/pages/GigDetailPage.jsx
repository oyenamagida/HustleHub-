import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { toUserMessage } from "../api/ApiError";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { formatCurrency } from "../utils/format";
import { categoryLabel } from "../utils/validators";
import BookingForm from "../components/BookingForm";
import Alert from "../components/Alert";

export default function GigDetailPage() {

  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: gig, error, loading } = useApi(() => api.getGig(id), [id]);
  const [deleteError, setDeleteError] = useState(null);

  async function handleDelete() {
    if (!window.confirm("Delete this gig? This cannot be undone.")) return;
    try {
      await api.deleteGig(id);
      navigate("/dashboard");
    } catch (err) {
      setDeleteError(err);
    }
  }


  if (loading) return <p>Loading gig...</p>;

  if (error) return <Alert reference={error.reference}>{toUserMessage(error)}</Alert>;

  //this is only used to decide which buttons to show. The backend still checks
//ownership on every update and delete.
  const isOwner = user.role === "freelancer" && String(gig.freelancerId) === String(user.id);

  return (
    <section className="detail">
      <Link to="/gigs">&larr; Back to gigs</Link>

      <article className="card">
        <span className="badge">{categoryLabel(gig.category)}</span>
        <h1>{gig.title}</h1>
        <p className="muted">by {gig.freelancerName}</p>
        <p className="description">{gig.description}</p>
        <p className="price">{formatCurrency(gig.price)}</p>
        <p className="muted small">Delivered in {gig.deliveryDays} days</p>

        {isOwner && (
          <div className="actions">
            <Link className="btn" to={`/gigs/${gig.id}/edit`}>
              Edit gig
            </Link>
            <button type="button" className="btn btn-danger" onClick={handleDelete}>
              Delete gig
            </button>
          </div>
        )}
        <Alert reference={deleteError?.reference}>{deleteError && toUserMessage(deleteError)}</Alert>
      </article>

      {/* Only clients can book. */}
      {user.role === "client" && <BookingForm gig={gig} />}
    </section>

  );
}


