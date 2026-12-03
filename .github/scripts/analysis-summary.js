// Turns the static analysis reports in reports/ into a Markdown table.
// The CI pipeline adds it to the run's summary page and to the report artifact.
// Run from the project root after the reports are written (see ci.yml).
const fs = require("fs");

// Returns the parsed report, or null if the file is missing or not valid JSON
function load(readFile) {
  try {
    return JSON.parse(readFile());
  } catch {
    return null;
  }
}

const eslintBackend = load(() => fs.readFileSync("reports/eslint-backend.json", "utf8"));
const eslintFrontend = load(() => fs.readFileSync("reports/eslint-frontend.json", "utf8"));
const auditBackendProd = load(() => fs.readFileSync("reports/npm-audit-backend-prod.json", "utf8"));
const auditBackendAll = load(() => fs.readFileSync("reports/npm-audit-backend-all.json", "utf8"));
const auditFrontend = load(() => fs.readFileSync("reports/npm-audit-frontend.json", "utf8"));

function eslintRow(name, report) {
  if (!Array.isArray(report)) return `| ${name} | report missing | X fail |`;
  const errors = report.reduce((sum, file) => sum + file.errorCount, 0);
  const warnings = report.reduce((sum, file) => sum + file.warningCount, 0);
  const status = errors + warnings === 0 ? "+ pass" : "X fail";
  return `| ${name} | ${report.length} files: ${errors} errors, ${warnings} warnings | ${status} |`;
}

// gated = true: high or critical findings fail the pipeline
function auditRow(name, report, gated) {
  if (!report || !report.metadata) return `| ${name} | report missing | X fail |`;
  const { critical, high, moderate, low } = report.metadata.vulnerabilities;
  const counts = `${critical} critical, ${high} high, ${moderate} moderate, ${low} low`;
  if (!gated) return `| ${name} | ${counts} | ! reported only |`;
  return `| ${name} | ${counts} | ${critical + high === 0 ? "+ pass" : "X fail"} |`;
}

const lines = [
  "## Static analysis results",
  "",
  "| Check | Result | Status |",
  "|---|---|---|",
  eslintRow("ESLint + eslint-plugin-security: backend", eslintBackend),
  eslintRow("ESLint + eslint-plugin-security: frontend", eslintFrontend),
  auditRow("npm audit: backend production dependencies", auditBackendProd, true),
  auditRow("npm audit: frontend, all dependencies", auditFrontend, true),
  auditRow("npm audit: backend including dev tools", auditBackendAll, false),
];

// Every ESLint finding, so it can be fixed without searching the logs
const findings = [...(eslintBackend || []), ...(eslintFrontend || [])].flatMap((file) =>
  file.messages.map((m) => {
    const where = file.filePath.replace(`${process.cwd()}/`, "");
    return `- \`${where}:${m.line}\` ${m.message} (${m.ruleId || "parse error"})`;
  })
);
if (findings.length > 0) lines.push("", "### ESLint findings", "", ...findings);

    //The vulnerable packages that only come from development tools
if (auditBackendAll && auditBackendAll.vulnerabilities) {
  const packages = Object.entries(auditBackendAll.vulnerabilities)
    .map(([name, info]) => `${name} (${info.severity})`)
    .join(", ");
  if (packages) lines.push("", "### Backend dev-tool advisories (not in the API image)", "", packages);
}

console.log(lines.join("\n"));
