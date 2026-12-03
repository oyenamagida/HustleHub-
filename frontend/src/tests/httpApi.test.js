// Tests for the real API client
// fetch is replaced with a fake, so no server is needed.
import { afterEach, describe, it, expect, vi } from "vitest";
import * as httpApi from "../api/httpApi";
import { saveSession, getToken } from "../api/session";

// Makes fetch answer each URL with the given status and JSON body.
function fakeServer(routes) {
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const [status, body] = routes[url] || [404, { success: false, message: "Route not found." }];
    return { ok: status < 400, status, json: async () => body };
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe("httpApi (real API client)", () => {
  it("joins each booking to its transaction reference and maps the backend's field names", async () => {
    saveSession("token-123", { id: "c1", name: "Clara", role: "client" });
    fakeServer({
      "/api/bookings/me": [200, { success: true, data: [{ _id: "b1", __v: 0, gigTitle: "Logo", priceAtBooking: 500 }] }],
      "/api/transactions/me": [200, { success: true, data: [{ _id: "t1", bookingId: "b1", reference: "SIM-ABC123" }] }],
    });

    const [booking] = await httpApi.getBookings();

    expect(booking).toMatchObject({ id: "b1", amount: 500, transactionReference: "SIM-ABC123" });
    expect(booking).not.toHaveProperty("_id");
    expect(booking).not.toHaveProperty("__v");
  });

  it("sends the token and reads the income summary from /api/transactions/income", async () => {
    saveSession("token-123", { id: "f1", name: "Bob", role: "freelancer" });
    fakeServer({
      "/api/transactions/income": [200, { success: true, data: { totalIncome: 1500, transactionCount: 3, taxRate: 0.18, estimatedTax: 270, netIncome: 1230 } }],
    });

    const summary = await httpApi.getIncomeSummary();

    expect(summary).toMatchObject({ totalIncome: 1500, bookingCount: 3, estimatedTax: 270 });
    const [, options] = fetch.mock.calls[0];
    expect(options.headers.Authorization).toBe("Bearer token-123");
  });

  it("signs the user out when the server rejects their token (401)", async () => {
    saveSession("expired-token", { id: "f1", name: "Bob", role: "freelancer" });
    const expired = vi.fn();
    window.addEventListener("auth:expired", expired);
    fakeServer({ "/api/gigs?limit=50": [401, { success: false, message: "Session has expired. Please log in again." }] });

    await expect(httpApi.getGigs()).rejects.toMatchObject({ status: 401, message: "Session has expired. Please log in again." });
    expect(expired).toHaveBeenCalled();
    expect(getToken()).toBeNull();
    window.removeEventListener("auth:expired", expired);
  });

  it("keeps a \"__proto__\" key in a response as plain data, so it can't change the object's prototype", async () => {
    saveSession("token-123", { id: "c1", name: "Clara", role: "client" });
    const gig = JSON.parse('{"_id": "g1", "title": "Logo design", "__proto__": {"isAdmin": true}}');
    fakeServer({ "/api/gigs?limit=50": [200, { success: true, data: [gig] }] });
 
    const [result] = await httpApi.getGigs();
 
    expect(result.id).toBe("g1");
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result.isAdmin).toBeUndefined();
  });

  it("shows a clear message when the backend is not running (proxy 502)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 502, json: async () => { throw new Error("not JSON"); } })));
    await expect(httpApi.getGigs()).rejects.toMatchObject({ message: "Unable to reach the server. Please try again shortly." });
  });
});
