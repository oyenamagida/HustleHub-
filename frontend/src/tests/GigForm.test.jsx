import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GigForm from "../components/GigForm";
import ApiError from "../api/ApiError";


async function fillValidGig(user) {
  await user.type(screen.getByLabelText("Title"), "Website speed tune-up");
  await user.type(screen.getByLabelText("Description"), "I will make your website load faster.");
  await user.selectOptions(screen.getByLabelText("Category"), "Development");
  await user.type(screen.getByLabelText("Price (R)"), "1500");
  await user.type(screen.getByLabelText("Delivery time (days)"), "3");
}

describe("GigForm", () => {
  it("shows an error under each invalid field and does not submit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<GigForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Save gig" }));

    expect(screen.getByText(/Title must be 5-100 characters/)).toBeInTheDocument();
    expect(screen.getByText("Description must be 20-1000 characters.")).toBeInTheDocument();
    
    expect(screen.getByText("Choose a category.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects HTML tags in the description", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<GigForm onSubmit={onSubmit} />);

    await fillValidGig(user);
    await user.clear(screen.getByLabelText("Description"));
    await user.type(screen.getByLabelText("Description"), "<script>alert('x')</script> extra words");
    await user.click(screen.getByRole("button", { name: "Save gig" }));

    expect(screen.getByText(/characters that are not allowed/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits only the five gig fields, with numbers converted", async () => {
    const user = userEvent.setup();    
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<GigForm onSubmit={onSubmit} />);



    await fillValidGig(user);
    await user.click(screen.getByRole("button", { name: "Save gig" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Website speed tune-up",
      description: "I will make your website load faster.",
      category: "development",
      price: 1500,
      deliveryDays: 3,
    });

  });

  it("shows the server's message if saving is refused", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(403, "You can only change your own gigs."));
    render(<GigForm onSubmit={onSubmit} />);


    await fillValidGig(user);
    await user.click(screen.getByRole("button", { name: "Save gig" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("You can only change your own gigs.");
  });
});

