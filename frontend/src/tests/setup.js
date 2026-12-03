//rnsu before every test file
import "@testing-library/jest-dom/vitest"; // adds matchers like toBeInTheDocument()
import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { resetMockData } from "../api/mockApi";


//Every test starts with fresh sample data and with nobody signed in
beforeEach(() => {
  resetMockData();
  sessionStorage.clear();
  localStorage.clear();
});

afterEach(() => {
  cleanup(); //removes whatever the test rendered
});
