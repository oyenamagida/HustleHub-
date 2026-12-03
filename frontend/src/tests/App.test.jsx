import { describe, it, expect } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { notifySessionExpired } from "../api/session";
import { MOCK_PASSWORD } from "../api/mockData";
import { client, freelancer, signInAs } from "./testUtils";

//this checks that: signed out visitors go to login, a client is blocked from the dashboard, 
// a rejected token signs the user out, and neither the token nor the email ever appears on screen

function renderApp(route, user) {
  if (user) signInAs(user);
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("App routing and access control", () => {
  it("sends a signed-out visitor to the login page", () => {
    renderApp("/dashboard");
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("blocks a client from the freelancer dashboard", () => {
    renderApp("/dashboard", client);
    expect(screen.getByRole("alert")).toHaveTextContent("You do not have permission to view this page.");
  });

  it("signs the user out when the server rejects their token", async () => {
    renderApp("/gigs", client);
    await screen.findByRole("heading", { name: "Browse gigs" });

    act(() => notifySessionExpired());  //what httpApi does on a 401

    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(sessionStorage.getItem("hh_token")).toBeNull();
  });

  it("never shows the token or the user's email on screen", async () => {
    renderApp("/gigs", freelancer);
    await screen.findByRole("heading", { name: "Browse gigs" });

    const pageText = document.body.textContent;
    expect(pageText).toContain("Bob Jefferson");
    expect(pageText).not.toContain(sessionStorage.getItem("hh_token"));
    expect(pageText).not.toContain(freelancer.email);
  });
  
});

describe("Logging out", () => {
  it("does not send the next person to the previous user's page", async () => {
    const user = userEvent.setup();
    renderApp("/bookings", freelancer);
    await screen.findByRole("heading", { name: "Bookings received" });
 
    await user.click(screen.getByRole("button", { name: "Log out" }));
    await user.type(await screen.findByLabelText("Email"), client.email);
    await user.type(screen.getByLabelText("Password"), MOCK_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Log in" }));
 
    // The client starts on their own default page, not the freelancer's.
    expect(await screen.findByRole("heading", { name: "Browse gigs" })).toBeInTheDocument();
  });
});
