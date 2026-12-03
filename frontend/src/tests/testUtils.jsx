import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { saveSession } from "../api/session";
import { seedUsers } from "../api/mockData";

//using the sample accounts from mockData.js
export const freelancer = seedUsers[0];         // Bob: owns gigs g1 and g3
export const otherFreelancer = seedUsers[1];    // pual: owns gigs g2 and g4
export const client = seedUsers[2];              // Lerato

//Signs a sample user in the same way as a real login
export function signInAs(user) {
  saveSession(`mock.${user.id}`, user);
}

//Shows the current URL, so a test can check where a page navigated to
function CurrentPath() {
  return <p data-testid="current-path">{useLocation().pathname}</p>;
}

// Renders one page at `route`, inside the same providers the real app uses.
//renderPage(<GigDetailPage />, { route: "/gigs/g1", path: "/gigs/:id", user: client })
export function renderPage(ui, { route = "/", path = "/", user } = {}) {
    
  if (user) signInAs(user);
  return render(

    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <Routes>
          <Route path={path} element={ui} />
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}



