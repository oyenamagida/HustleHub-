import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RegisterPage from "../pages/RegisterPage";
import { renderPage } from "./testUtils";

const renderRegister = () => renderPage(<RegisterPage />, { route: "/register", path: "/register" });

async function fillForm(user, { name, email, password, confirmPassword = password }) {

  await user.type(screen.getByLabelText("Full name"), name);
  await user.type(screen.getByLabelText("Email"), email);
  
  await user.type(screen.getByLabelText("Password"), password);
  await user.type(screen.getByLabelText("Confirm password"), confirmPassword);
}

describe("RegisterPage", () => {

  it("only offers the client and freelancer roles (no admin)", () => {
    renderRegister();
    const roles = screen.getAllByRole("option").map((option) => option.value);

    expect(roles).toEqual(["client", "freelancer"]);
  });

  it("explains the password rules when the password is weak", async () => {
    const user = userEvent.setup();
    renderRegister();

    await fillForm(user, { name: "New Person", email: "new@example.com", password: "password" });
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText(/Password must be 8-72 characters/)).toBeInTheDocument();
  });


  it("shows the server's message when the email is already registered", async () => {

    const user = userEvent.setup();
    renderRegister();

    await fillForm(user, { name: "Lerato Again", email: "lerato@example.com", password: "Str0ng!Pass" });
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A user with this email already exists.");
  });


  it("creates the account and sends the new user to the login page", async () => {
    const user = userEvent.setup();
    renderRegister();

    await fillForm(user, { name: "New Person", email: "new@example.com", password: "Str0ng!Pass" });
    await user.selectOptions(screen.getByLabelText("I want to"), "freelancer");
    await user.click(screen.getByRole("button", { name: "Create account" }));


    expect(await screen.findByTestId("current-path")).toHaveTextContent("/login");
  });
});
