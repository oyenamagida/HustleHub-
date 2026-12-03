import { useState } from "react";
import { toUserMessage, toFieldErrors } from "../api/ApiError";
import { CATEGORIES, categoryLabel, validateGig, toGigPayload, hasErrors } from "../utils/validators";
import FormField from "./FormField";
import Alert from "./Alert";

const EMPTY = { title: "", description: "", category: "", price: "", deliveryDays: "" };

//shared with "create gig" and "edit gig". The page decides what onSubmit does
export default function GigForm({ initialValues = EMPTY, onSubmit, submitLabel = "Save gig" }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateGig(values);
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    setServerError(null);
    try {
      await onSubmit(toGigPayload(values));         //the only 5 allowed fields
    } catch (error) {
      setServerError(error);
      setErrors(toFieldErrors(error));
      setSaving(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <Alert reference={serverError?.reference}>
        {serverError && toUserMessage(serverError)}
      </Alert>

      <FormField label="Title" name="title" maxLength={100}
        value={values.title} onChange={handleChange} error={errors.title} />
      <FormField as="textarea" label="Description" name="description" rows={5} maxLength={1000}
        hint="20-1000 characters."
        value={values.description} onChange={handleChange} error={errors.description} />
      <FormField as="select" label="Category" name="category"
        value={values.category} onChange={handleChange} error={errors.category}>
        <option value="">Choose a category</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {categoryLabel(c)}
          </option>
        ))}
      </FormField>

      <div className="field-row">
        <FormField label="Price (R)" name="price" type="number" min="50" max="100000" step="0.01"
          value={values.price} onChange={handleChange} error={errors.price} />
        <FormField label="Delivery time (days)" name="deliveryDays" type="number" min="1" max="90" step="1"
          value={values.deliveryDays} onChange={handleChange} error={errors.deliveryDays} />
      </div>

      <button type="submit" className="btn" disabled={saving}>
        {saving ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}



