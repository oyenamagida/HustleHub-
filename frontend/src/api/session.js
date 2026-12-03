//here is where the signed-in user's JWT and public profile are kept

// its a sessionStorage, not localStorage
//- it survives a page refresh, but is wiped when the tab is closed,
//  so a token is not left lying around on a shared computer

const TOKEN_KEY = "hh_token";
const USER_KEY = "hh_user";

export function saveSession(token, user) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY));
  } catch {
    return null; //corrupted value-> treat as signed out
  }
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

//Called by the API layer when the server rejects our token (expired, tampered with, or the account no longer exists)
//  AuthContext listens for this event and signs the user out of the UI
export function notifySessionExpired() {
  clearSession();
  window.dispatchEvent(new Event("auth:expired"));
}

