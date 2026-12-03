import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import GigBrowsePage from "../pages/GigBrowsePage";
import GigCard from "../components/GigCard";
import { client, freelancer, renderPage } from "./testUtils";

const renderBrowse = (user) => renderPage(<GigBrowsePage />, { route: "/gigs", path: "/gigs", user });

describe("GigBrowsePage", () => {

  it("lists every gig from the API", async () => {
    renderBrowse(client);

    const cards = await screen.findAllByRole("article");

    expect(cards).toHaveLength(4);
    expect(screen.getByText("Logo and brand identity pack")).toBeInTheDocument();
  });


  it("filters gigs as the user types in the search box", async () => {
    const user = userEvent.setup();

    renderBrowse(client);
    await screen.findAllByRole("article");
    await user.type(screen.getByLabelText("Search gigs"), "logo");


    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("Logo and brand identity pack")).toBeInTheDocument();
  });


  it("filters gigs by category", async () => {
    const user = userEvent.setup();

    renderBrowse(client);

    await screen.findAllByRole("article");
    await user.selectOptions(screen.getByLabelText("Filter by category"), "Other");


    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("Grade 12 maths tutoring (4 sessions)")).toBeInTheDocument();
  });


  it("hides the New gig button from clients", async () => {
    renderBrowse(client);
    
    await screen.findAllByRole("article");
    expect(screen.queryByRole("link", { name: "+ New gig" })).not.toBeInTheDocument();
  });

  it("shows the New gig button to freelancers", async () => {
    renderBrowse(freelancer);

    expect(await screen.findByRole("link", { name: "+ New gig" })).toBeInTheDocument();
  });
});

describe("GigCard", () => {
  it("shows a malicious title as plain text instead of running it (XSS)", () => {

    const attack = '<img src=x onerror="alert(1)">';
    const { container } = render(
      <MemoryRouter>
        <GigCard gig={{ id: "x1", title: attack, category: "other", freelancerName: "Test", price: 100, deliveryDays: 1 }} />
      </MemoryRouter>
    );
    
    expect(screen.getByText(attack)).toBeInTheDocument();   //visible as text
    expect(container.querySelector("img")).toBeNull();          //,but no img element was created
  });
});
