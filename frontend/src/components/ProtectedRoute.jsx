import {Navigate, useLocation} from "react-router-dom";
import {useAuth } from "../context/AuthContext";

//Wraps a page that needs a signed-in user 

//This is just for user expereince, it doesnt give any extar security
export default function ProtectedRoute({ roles, children }) {

  const { user, signedOut } = useAuth();
  const location = useLocation();

  if (!user) {
    //stores where they were going, so that login can send them back there
    // Skipped after a deliberate log out, so that the next person to log in starts fresh
    const state = signedOut ? undefined : { from: location.pathname };
    return <Navigate to="/login" replace state={state} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="alert alert-error" role="alert">
        You do not have permission to view this page.
      </div>
    );
  }

  return children;
}
