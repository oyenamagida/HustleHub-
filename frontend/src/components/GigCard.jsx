import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/format";
import { categoryLabel } from "../utils/validators";

//One gig in the browse grid
//Every value is rendered with {curly braces}
export default function GigCard({ gig }) {
  return (
    <article className="card gig-card">
      <span className="badge">{categoryLabel(gig.category)}</span>
      <h3>
        <Link to={`/gigs/${gig.id}`}>{gig.title}</Link>
      </h3>
      <p className="muted">by {gig.freelancerName}</p>
      <p className="price">{formatCurrency(gig.price)}</p>
      <p className="muted small">Delivered in {gig.deliveryDays} days</p>
    </article>
  );
}
