import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import IncomeChart from "../components/IncomeChart";

//the same shape the real /income endpoint sends
const sample = {
  totalIncome: 4500,
  estimatedTax: 810,
  netIncome: 3690,
  byMonth: [
    { year: 2026, month: 10, income: 1200, count: 1 },
    { year: 2026, month: 11, income: 3300, count: 1 },
  ],
};

describe("IncomeChart", () => {
  it("draws one bar per month with month names and amounts", () => {
    const { container } = render(<IncomeChart {...sample} />);

    expect(screen.getByRole("img", { name: /bar chart of income/i })).toBeInTheDocument();
    expect(container.querySelectorAll("rect.chart-bar")).toHaveLength(2);
    expect(screen.getByText("Oct")).toBeInTheDocument();
    expect(screen.getByText("Nov")).toBeInTheDocument();
    expect(screen.getByText("R 3,300")).toBeInTheDocument();
  });

  it("shows the tax and income after tax split", () => {
    render(<IncomeChart {...sample} />);

    expect(screen.getByText(/Tax: R\s810\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Net after tax: R\s3,690\.00/)).toBeInTheDocument();
  });

  it("shows a friendly message when there is no income", () => {
    const { container } = render(
      <IncomeChart totalIncome={0} estimatedTax={0} netIncome={0} byMonth={[]} />
    );

    expect(screen.getByText(/No income yet/)).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("still works when byMonth is missing (mock mode): only the split bar", () => {
    const { container } = render(
      <IncomeChart totalIncome={4500} estimatedTax={810} netIncome={3690} />
    );

    expect(container.querySelectorAll("rect.chart-bar")).toHaveLength(0);
    expect(screen.getByText("Where your income goes")).toBeInTheDocument();
  });
});