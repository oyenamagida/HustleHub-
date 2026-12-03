import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "../pages/LoginPage";
import { MOCK_PASSWORD } from "../api/mockData";
import { renderPage } from "./testUtils";

const renderLogin = () => renderPage(<LoginPage />, { route: "/login", path: "/login" });

describe("LoginPage", () => {
  it("renders the email and password fields", () => {
    renderLogin();
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    //type="password" means the browser hides what is typed
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("shows validation messages instead of submitting an empty form", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
  });

  it("shows a generic error and clears the password when login fails", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), "bob@example.com");
    await user.type(screen.getByLabelText("Password"), "Wrong!Pass1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("signs a freelancer in, keeps the token in sessionStorage and opens the dashboard", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), "bob@example.com");
    await user.type(screen.getByLabelText("Password"), MOCK_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByTestId("current-path")).toHaveTextContent("/dashboard");
    expect(sessionStorage.getItem("hh_token")).toBeTruthy();
    expect(localStorage.length).toBe(0);        //nothing is left behind after the tab closes
  });
});