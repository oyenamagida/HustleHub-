import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GigDetailPage from "../pages/GigDetailPage";
import { localISODate } from "../utils/format";
import { client, freelancer, renderPage } from "./testUtils";

const renderGig = (id, user) =>
  renderPage(<GigDetailPage />, { route: `/gigs/${id}`, path: "/gigs/:id", user });


const daysFromToday = (days) => localISODate(new Date(Date.now() + days * 86400000));


describe("GigDetailPage", () => {
  it("lets a client book a gig and shows the transaction reference", async () => {
    const user = userEvent.setup();
    renderGig("g2", client);

    await screen.findByRole("heading", { name: "Book this gig" });

    await user.type(screen.getByLabelText("Preferred start date"), daysFromToday(7));
    await user.type(screen.getByLabelText("Notes for the freelancer (optional)"), "Green and gold please.");
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));


    expect(await screen.findByRole("heading", { name: "Booking confirmed" })).toBeInTheDocument();
    expect(screen.getByText(/^TXN-/)).toBeInTheDocument();
  });


  it("refuses a start date in the past", async () => {
    const user = userEvent.setup();
    renderGig("g2", client);

    await screen.findByRole("heading", { name: "Book this gig" });

    await user.type(screen.getByLabelText("Preferred start date"), daysFromToday(-2));
    await user.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(screen.getByText("The start date cannot be in the past.")).toBeInTheDocument();
  });

  it("shows Edit and Delete to the gig's owner, with no booking form", async () => {
    renderGig("g1", freelancer); //Bob owns g1

    expect(await screen.findByRole("link", { name: "Edit gig" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete gig" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Book this gig" })).not.toBeInTheDocument();
  });

  it("hides Edit and Delete from a freelancer who does not own the gig", async () => {
    renderGig("g2", freelancer);    //g2 belongs to Paul

    await screen.findByRole("heading", { name: "Logo and brand identity pack" });

    expect(screen.queryByRole("link", { name: "Edit gig" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete gig" })).not.toBeInTheDocument();
  });

  it("shows the server's message for a gig that does not exist", async () => {
    renderGig("does-not-exist", client);
    
    expect(await screen.findByRole("alert")).toHaveTextContent("Gig not found.");
  });
});
