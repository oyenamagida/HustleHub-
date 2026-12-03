import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { toUserMessage } from "../api/ApiError";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import GigForm from "../components/GigForm";
import Alert from "../components/Alert";

//  /gigs/new    , creates a gig
//  /gigs/:id/edit   , edits an existing gig (owner only)
export default function GigFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: gig, error, loading } = useApi(    
    () => (isEdit ? api.getGig(id) : Promise.resolve(null)),
    [id]
  );

  async function handleSubmit(payload) {
    const saved = isEdit ? await api.updateGig(id, payload) : await api.createGig(payload);
    navigate(`/gigs/${saved.id}`);
  }

  if (loading) return <p>Loading...</p>;

  if (error) return <Alert reference={error.reference}>{toUserMessage(error)}</Alert>;

  //a friendly early message. so that even if someone skipped this screen, the server
    //would still refuse to update a gig they do not own (403)
  if (isEdit && String(gig.freelancerId) !== String(user.id)) {
    return <Alert>You can only edit your own gigs.</Alert>;
  }


  //inputs work with strings, converting the stored numbers back to text
  const initialValues = gig
    ? {
        title: gig.title,
        description: gig.description,
        category: gig.category,
        price: String(gig.price),
        deliveryDays: String(gig.deliveryDays),
      }
    : undefined;

  return (
    <section className="form-page">
      <Link to={isEdit ? `/gigs/${id}` : "/dashboard"}>&larr; Back</Link>
      <h1>{isEdit ? "Edit gig" : "Create a new gig"}</h1>
      <GigForm
        initialValues={initialValues}
        onSubmit={handleSubmit}
        submitLabel={isEdit ? "Save changes" : "Publish gig"}
      />
    </section>
  );
}
