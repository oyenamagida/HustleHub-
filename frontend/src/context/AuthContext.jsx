import { createContext, useContext, useEffect, useState } from "react";

import api from "../api";

import { saveSession, clearSession, getStoredUser } from "../api/session";

//this 'shares' who is signed in with every page, plus the login and logout functions
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  //Starts from sessionStorage so a page refresh keeps the user signed in
  const [user, setUser] = useState(() => getStoredUser());

  // True after the user clicks "Log out". ProtectedRoute then does NOT remember
  // the page they were on, so the next person to log in starts fresh.
  const [signedOut, setSignedOut] = useState(false);

  async function login(email, password) {
    const result = await api.login(email, password);

    saveSession(result.token, result.user);
    setSignedOut(false);
    setUser(result.user);

    return result.user;
  }

  function logout() {
    // Ask the server to revoke the token (Part 3). This reads the token
    // before clearSession() runs below, and a failure is ignored, so the
    // user is always signed out in the browser even if the server is down.
    api.logout().catch(() => {});

    clearSession();
    setSignedOut(true);
    setUser(null);
  }

  //The API layer send "auth:expired" when the server rejects our token
  //Signing out here sends the user back to the login page instead of
  // leaving them on a page that can no longer load any data
  useEffect(() => {
    const handleExpired = () => setUser(null);

    window.addEventListener("auth:expired", handleExpired);
    
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, signedOut, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}