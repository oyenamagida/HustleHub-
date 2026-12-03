import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

import { toUserMessage } from "../api/ApiError";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { CATEGORIES, categoryLabel } from "../utils/validators";
import GigCard from "../components/GigCard";
import Alert from "../components/Alert";

export default function GigBrowsePage() {

  const { user } = useAuth();
  const { data: gigs, error, loading } = useApi(() => api.getGigs());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  if (loading) return <p>Loading gigs...</p>;

  if (error) return <Alert reference={error.reference}>{toUserMessage(error)}</Alert>;

//filtering happens in the browser, so typing in the search box never builds a database query from user input
  const term = search.trim().toLowerCase();
  const visible = gigs.filter(
    (gig) =>
      (category === "All" || gig.category === category) &&
      (gig.title.toLowerCase().includes(term) || gig.description.toLowerCase().includes(term))
  );

  return (
    <section>
      <div className="section-header">
        <h1>Browse gigs</h1>
        {user.role === "freelancer" && (
          <Link className="btn" to="/gigs/new">
            + New gig
          </Link>
        )}
      </div>

      <div className="filters">
        <input
          type="search"
          aria-label="Search gigs"
          placeholder="Search by title or description"
          maxLength={50}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(c)}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="muted">No gigs match your search.</p>
      ) : (
        <div className="grid">
          {visible.map((gig) => (
            <GigCard key={gig.id} gig={gig} />
          ))}
        </div>
      )}
    </section>
  );
}
