import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import DashboardPage from "../pages/DashboardPage";
import * as mockApi from "../api/mockApi";
import { clearSession } from "../api/session";
import { localISODate } from "../utils/format";
import { client, freelancer, renderPage, signInAs } from "./testUtils";


const renderDashboard = () =>
  renderPage(<DashboardPage />, { route: "/dashboard", path: "/dashboard", user: freelancer });

//The value shown inside the stat box with this label
const statValue = (label) => screen.getByText(label).nextElementSibling;

describe("DashboardPage", () => {
  it("shows the freelancer's income, estimated tax, gigs and payments", async () => {
    renderDashboard();
    await screen.findByRole("heading", { name: "Welcome back, Bob Jefferson" });

    expect(statValue("Total income")).toHaveTextContent("R 4,500.00");
    expect(statValue("Estimated tax (18%)")).toHaveTextContent("R 810.00");
    expect(statValue("Estimated income after tax")).toHaveTextContent("R 3,690.00");
    expect(screen.getByText("Grade 12 maths tutoring (4 sessions)")).toBeInTheDocument();
    expect(screen.getByText("TXN-DEMO0001")).toBeInTheDocument();
  });

  it("includes a new booking in the freelancer's income", async () => {
    //a client books bob's R1 200 tutoring gig
    signInAs(client);
    await mockApi.createBooking({ gigId: "g3", scheduledDate: localISODate(), notes: "" });
    clearSession();


    //then bob's income goes from R4 500 to R5 700
    renderDashboard();
    await screen.findByRole("heading", { name: "Welcome back, Bob Jefferson" });

    expect(statValue("Total income")).toHaveTextContent("R 5,700.00");
    expect(statValue("Paid bookings")).toHaveTextContent("2");
  });
});
