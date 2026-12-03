

import { describe, it, expect } from "vitest";
import * as mockApi from "../api/mockApi";
import { MOCK_PASSWORD, seedUsers } from "../api/mockData";
import { saveSession } from "../api/session";
import { localISODate } from "../utils/format";

const [freelancer, , client] = seedUsers; // Bob (freelancer), Lerato (client)
const signInAs = (user) => saveSession(`mock.${user.id}`, user);

const nextWeek = localISODate(new Date(Date.now() + 7 * 86400000));
const gigInput = {
  title: "Updated title",
  description: "An updated description that is long enough.",
  category: "other",
  price: 500,
  deliveryDays: 3,
};

describe("mock API (follows the API contract)", () => {
  it("gives the same error for a wrong password and an unknown email", async () => {
    const expected = { status: 401, message: "Invalid email or password." };
    await expect(mockApi.login("bob@example.com", "Wrong!Pass1")).rejects.toMatchObject(expected);
    await expect(mockApi.login("nobody@example.com", MOCK_PASSWORD)).rejects.toMatchObject(expected);
  });

  it("rejects requests that have no token (401)", async () => {
    await expect(mockApi.getGigs()).rejects.toMatchObject({ status: 401 });
  });

  it("stops a freelancer changing someone else's gig (403)", async () => {
    signInAs(freelancer); // Bob; gig g2 belongs to Paul
    await expect(mockApi.updateGig("g2", gigInput)).rejects.toMatchObject({ status: 403 });
    await expect(mockApi.deleteGig("g2")).rejects.toMatchObject({ status: 403 });
  });

  it("stops a client creating gigs (403)", async () => {
    signInAs(client);
    await expect(mockApi.createGig(gigInput)).rejects.toMatchObject({ status: 403 });
  });

  it("charges the gig's price, not a price sent by the client", async () => {
    signInAs(client);
    const { booking, transaction } = await mockApi.createBooking({
      gigId: "g2",  //costs R1 800
      scheduledDate: nextWeek,
      notes: "",
      amount: 1,    //its a tampered field, must be ignored
    });
    expect(booking.amount).toBe(1800);
    expect(transaction.amount).toBe(1800);
    expect(booking.transactionReference).toBe(transaction.reference);
  });
});
