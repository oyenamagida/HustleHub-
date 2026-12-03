import {Link, NavLink, useNavigate } from "react-router-dom";
import {useAuth } from "../context/AuthContext";


export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();

    navigate("/login");
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        HustleHub+
      </Link>
      <nav>
        {user ? (
          <>
            <NavLink to="/gigs">Browse gigs</NavLink>
            <NavLink to="/bookings">
              {user.role === "freelancer" ? "Bookings received" : "My bookings"}
            </NavLink>
            {user.role === "freelancer" && <NavLink to="/dashboard">Dashboard</NavLink>}
            {/*Name and role only*/}
            <span className="nav-user">
              {user.name} ({user.role})
            </span>
            <button type="button" className="btn btn-small btn-light" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
