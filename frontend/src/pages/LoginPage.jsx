import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toUserMessage } from "../api/ApiError";
import { validateLogin, hasErrors } from "../utils/validators";
import FormField from "../components/FormField";
import Alert from "../components/Alert";


export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: "", password: "" });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {    
    event.preventDefault();

    const found = validateLogin(values);
    setErrors(found);

    if (hasErrors(found)) return;

    setLoading(true);
    setServerError(null);

    try {
      const user = await login(values.email.trim(), values.password);      
      const home = user.role === "freelancer" ? "/dashboard" : "/gigs";

      navigate(location.state?.from || home, { replace: true });

    } catch (error) {
      setServerError(error);
      //makes it so that we never leave a rejected password sitting in the form
      setValues({ ...values, password: "" });
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <h1>Log in</h1>
      <Alert type="success">{location.state?.notice}</Alert>
      <Alert reference={serverError?.reference}>
        {serverError && toUserMessage(serverError)}
      </Alert>

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <button type="submit" className="btn btn-block" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="muted">
        New to HustleHub+? <Link to="/register">Create an account here</Link>
      </p>
    </section>

  );
}

