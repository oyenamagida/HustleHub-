import { formatCurrency } from "../utils/format";

//Two simple charts drawn by hand with SVG (no chart library):
//  1. income per month as bars
//  2. one bar showing how the total splits into tax and money after tax
//Colours and sizes come from CSS classes (see "Charts" in index.css), so it also works with our strict CSP.

const WIDTH = 600;
const HEIGHT = 240;
const PAD = { top: 28, right: 10, bottom: 44, left: 10 };
const MAX_MONTHS = 12; //only the latest 12 months so the bars stay readable

//"R 4,500" with no cents, short enough to sit above a bar
const shortRand = (n) => "R\u00a0" + Math.round(n).toLocaleString("en-US");

//2026, 10 -> "Oct"
const monthName = (year, month) =>
  new Date(year, month - 1, 1).toLocaleDateString("en-ZA", { month: "short" });

function MonthlyBars({ byMonth }) {
  const months = byMonth.slice(-MAX_MONTHS);
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const baseY = PAD.top + plotH;
  const max = Math.max(...months.map((m) => m.income));
  const slot = plotW / months.length;
  const barW = Math.min(64, slot * 0.6);

  return (
    <div className="chart-card">
      <h3>Income by month</h3>
      <svg
        className="chart-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Bar chart of income for the last ${months.length} month(s) with income`}
      >
        <line className="chart-axis" x1={PAD.left} x2={WIDTH - PAD.right} y1={baseY} y2={baseY} />
        {months.map((m, i) => {
          const h = max > 0 ? (m.income / max) * plotH : 0;
          const x = PAD.left + slot * i + (slot - barW) / 2;
          const centre = x + barW / 2;
          return (
            <g key={`${m.year}-${m.month}`}>
              <rect className="chart-bar" x={x} y={baseY - h} width={barW} height={h} rx="3" />
              <text className="chart-text" x={centre} y={baseY - h - 6} textAnchor="middle">
                {shortRand(m.income)}
              </text>
              <text className="chart-text" x={centre} y={baseY + 16} textAnchor="middle">
                {monthName(m.year, m.month)}
              </text>
              <text className="chart-muted" x={centre} y={baseY + 32} textAnchor="middle">
                {m.year}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="muted small">Months with no income are not shown.</p>

      {/* the same numbers as a table for screen readers, hidden visually */}
      <table className="sr-only">
        <caption>Monthly income figures</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Income</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={`${m.year}-${m.month}`}>
              <td>{`${monthName(m.year, m.month)} ${m.year}`}</td>
              <td>{formatCurrency(m.income)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SplitBar({ totalIncome, estimatedTax, netIncome }) {
  const BAR_W = 560;
  const taxW = Math.round((estimatedTax / totalIncome) * BAR_W);

  return (
    <div className="chart-card">
      <h3>Where your income goes</h3>
      <svg
        className="chart-svg"
        viewBox={`0 0 ${BAR_W} 36`}
        role="img"
        aria-label={`Bar split into estimated tax ${formatCurrency(estimatedTax)} and income after tax ${formatCurrency(netIncome)}`}
      >
        <rect className="chart-tax" x="0" y="0" width={taxW} height="36" />
        <rect className="chart-net" x={taxW} y="0" width={BAR_W - taxW} height="36" />
      </svg>
      <ul className="chart-legend">
        <li>Gross income: {formatCurrency(totalIncome)}</li>
        <li>
          <span className="legend-swatch legend-tax" /> Tax: {formatCurrency(estimatedTax)}
        </li>
        <li>
          <span className="legend-swatch legend-net" /> Net after tax: {formatCurrency(netIncome)}
        </li>
      </ul>
    </div>
  );
}

//byMonth can be missing (mock mode doesn't send it), then only the split bar is shown
export default function IncomeChart({ byMonth, totalIncome, estimatedTax, netIncome }) {
  if (!(totalIncome > 0)) {
    return <p className="muted">No income yet. Your charts will appear after your first paid booking.</p>;
  }

  return (
    <div className="charts">
      {Array.isArray(byMonth) && byMonth.length > 0 && <MonthlyBars byMonth={byMonth} />}
      <SplitBar totalIncome={totalIncome} estimatedTax={estimatedTax} netIncome={netIncome} />
    </div>
  );
}