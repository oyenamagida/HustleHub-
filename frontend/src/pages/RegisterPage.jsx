import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

import { toUserMessage, toFieldErrors } from "../api/ApiError";
import { validateRegister, hasErrors } from "../utils/validators";
import FormField from "../components/FormField";
import Alert from "../components/Alert";

const EMPTY = { name: "", email: "", password: "", confirmPassword: "", role: "client" };

export default function RegisterPage() {
  const navigate = useNavigate();

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(false);


  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {

    event.preventDefault();

    const found = validateRegister(values);
    setErrors(found);

    if (hasErrors(found)) return;

    setLoading(true);
    setServerError(null);

    try {
        //confirmPassword is only checked here, we never sent it to the server
      await api.register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        role: values.role,        
      });
      navigate("/login", { state: { notice: "Account created. Please log in." } });

    } catch (error) {
      setServerError(error);
      setErrors(toFieldErrors(error)); //messages from a 400 response
      setValues({ ...values, password: "", confirmPassword: "" });
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <h1>Create an account</h1>
      <Alert reference={serverError?.reference}>
        {serverError && toUserMessage(serverError)}
      </Alert>

      <form onSubmit={handleSubmit} noValidate>
        <FormField label="Full name" name="name" autoComplete="name" maxLength={50}
          value={values.name} onChange={handleChange} error={errors.name} />
        <FormField label="Email" name="email" type="email" autoComplete="email" maxLength={254}
          value={values.email} onChange={handleChange} error={errors.email} />
        <FormField label="Password" name="password" type="password" autoComplete="new-password" maxLength={72}
          hint="8-72 characters, with an uppercase letter, a lowercase letter, a number and a special character."
          value={values.password} onChange={handleChange} error={errors.password} />
        <FormField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" maxLength={72}
          value={values.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />

        {/*only client and freelancer are shown as options. Admin accounts cannot be self-registered since that would be a pretty big security risk*/}
        <FormField as="select" label="I want to" name="role"
          value={values.role} onChange={handleChange} error={errors.role}>
          <option value="client">Hire freelancers (client)</option>
          <option value="freelancer">Offer my services (freelancer)</option>
        </FormField>

        <button type="submit" className="btn btn-block" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="muted">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}