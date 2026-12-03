import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { toUserMessage, toFieldErrors } from "../api/ApiError";
import { validateBooking, hasErrors } from "../utils/validators";
import { formatCurrency, localISODate } from "../utils/format";
import FormField from "./FormField";
import Alert from "./Alert";

//this lets a client book a gig, then shows the simulated payment confirmation
export default function BookingForm({ gig }) {
  const [values, setValues] = useState({ scheduledDate: "", notes: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateBooking(values);
    setErrors(found);
    if (hasErrors(found)) return;

    setSubmitting(true);
    setServerError(null);
    try {
      //only the gig id, date and notes are sent. The price is not sent, the server reads it from the gig, so it cannot be changed or tampered with
      const booked = await api.createBooking({
        gigId: gig.id,
        scheduledDate: values.scheduledDate,
        notes: values.notes.trim(),
      });
      setResult(booked);
    } catch (error) {
      setServerError(error);
      setErrors(toFieldErrors(error));
      setSubmitting(false);
    }
  }

  if (result) {
    const { transaction } = result;
    return (
      <div className="card confirmation" role="status">
        <h2>Booking confirmed</h2>
        <p>
          A simulated payment of <strong>{formatCurrency(transaction.amount)}</strong> has been
          recorded. No real money was charged.
        </p>
        <p>
          Transaction reference: <code>{transaction.reference}</code>
        </p>
        <Link to="/bookings">View my bookings</Link>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Book this gig</h2>
      <Alert reference={serverError?.reference}>
        {serverError && toUserMessage(serverError)}
      </Alert>
      <FormField label="Preferred start date" name="scheduledDate" type="date" min={localISODate()}
        value={values.scheduledDate} onChange={handleChange} error={errors.scheduledDate} />
      <FormField as="textarea" label="Notes for the freelancer (optional)" name="notes" rows={3} maxLength={300}
        value={values.notes} onChange={handleChange} error={errors.notes} />
      <p>
        Total: <strong>{formatCurrency(gig.price)}</strong>
        <span className="muted small"> (payment is simulated, no card details are collected)</span>
      </p>
      <button type="submit" className="btn" disabled={submitting}>
        {submitting ? "Booking..." : "Confirm booking"}
      </button>
    </form>
  );
}
