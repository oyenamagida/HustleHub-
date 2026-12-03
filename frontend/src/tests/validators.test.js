import { describe, it, expect } from "vitest";
import { validateRegister, validateGig, validateBooking, toGigPayload, categoryLabel } from "../utils/validators";
import { localISODate } from "../utils/format";


const validUser = {
  name: "Bob Jefferson",
  email: "bob@example.com",
  password: "Str0ng!Pass",
  confirmPassword: "Str0ng!Pass",
  role: "client",
};
const validGig = {
  title: "Responsive business website",
  description: "A mobile-friendly website with a contact form.",
  category: "development",
  price: "4500",
  deliveryDays: "7",
};
const daysFromToday = (days) => localISODate(new Date(Date.now() + days * 86400000));

describe("validateRegister", () => {
  it("accepts valid details", () => {
    expect(validateRegister(validUser)).toEqual({});
  });

  it("rejects a weak password", () => {
    const errors = validateRegister({ ...validUser, password: "password", confirmPassword: "password" });

    expect(errors).toHaveProperty("password");
  });

  it("rejects HTML in the name", () => {
    expect(validateRegister({ ...validUser, name: "<script>alert(1)</script>" })).toHaveProperty("name");
  });


  it("refuses the admin role", () => {
    expect(validateRegister({ ...validUser, role: "admin" })).toHaveProperty("role");
  });

  it("flags passwords that do not match", () => {

    expect(validateRegister({ ...validUser, confirmPassword: "Different!1" })).toHaveProperty("confirmPassword");

  });
});

describe("validateGig", () => {
  it("accepts a valid gig", () => {
    expect(validateGig(validGig)).toEqual({});
  });


  it("rejects HTML tags in the description", () => {
    const errors = validateGig({ ...validGig, description: "<img src=x onerror=alert(1)> great service" });
    expect(errors).toHaveProperty("description");
  });


  it("rejects prices that are too low, too high, badly formatted or missing", () => {
    for (const price of ["10", "100001", "99.999", "abc", ""]) {
      expect(validateGig({ ...validGig, price })).toHaveProperty("price");
    }
  });

});

describe("validateBooking", () => {

  it("rejects a start date in the past", () => {
    expect(validateBooking({ scheduledDate: daysFromToday(-1), notes: "" })).toHaveProperty("scheduledDate");
  });

  it("accepts a start date next week", () => {
    expect(validateBooking({ scheduledDate: daysFromToday(7), notes: "Thanks!" })).toEqual({});
  });
});

describe("toGigPayload", () => {
  it("keeps only the five gig fields and converts numbers", () => {
    const payload = toGigPayload({ ...validGig, freelancerId: "someone-else", isAdmin: true });

    expect(payload).toEqual({
      title: "Responsive business website",
      description: "A mobile-friendly website with a contact form.",
      category: "development",
      price: 4500,
      deliveryDays: 7,      
    }); 
           
  });
});

describe("categoryLabel", () => {
  it("only returns our own labels, never inherited object properties", () => {
    expect(categoryLabel("development")).toBe("Development");
    expect(categoryLabel("constructor")).toBe("constructor");
    expect(categoryLabel("__proto__")).toBe("__proto__");
  });
});
