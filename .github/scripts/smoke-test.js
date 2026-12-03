// Smoke test for uor Docker stack, run by the CI pipeline after "docker compose up".
//It'll prove that the containers work together: nginx serves the React app over HTTPS,
    //forwards /api/ to the API, and the API can read and write MongoDB

// Run it from the project root while the stack is up:
        //docker compose cp api:/certs/cert.pem smoke-ca.pem
        //node .github/scripts/smoke-test.js
const fs = require("fs");
const https = require("https");

//must trust the stack's own self-signed certificate, instead of switching certificate checks off
const agent = new https.Agent({ ca: fs.readFileSync("smoke-ca.pem") });

//Sends one HTTPS request to the client container on port 8443
function request(method, path, { body, token } = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const headers = { Accept: "application/json" };
    if (data) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    const req = https.request(
      { host: "localhost", port: 8443, path, method, headers, agent, timeout: 10000 },
      (res) => {
        let text = "";
        res.on("data", (chunk) => (text += chunk));
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
      }
    );
    req.on("timeout", () => req.destroy(new Error(`${method} ${path} timed out`)));
    req.on("error", reject);
    req.end(data);
  });
}

function json(response) {
  try {
    return JSON.parse(response.text);
  } catch {
    return {};
  }
}

//Stops the test with a clear message the first time a check fails
function expect(passed, description, detail) {
  if (!passed) throw new Error(`${description} (${detail})`);
  console.log(`  + ${description}`);
}

async function main() {
  console.log("Smoke testing https://localhost:8443 ...");

  const home = await request("GET", "/");
  expect(home.status === 200 && home.text.includes('<div id="root">'),
    "client: nginx serves the React app over HTTPS", `status ${home.status}`);
  expect(Boolean(home.headers["content-security-policy"]),
    "client: the Content-Security-Policy header is set", "header missing");

  const page = await request("GET", "/dashboard");
  expect(page.status === 200 && page.text.includes('<div id="root">'),
    "client: React Router pages fall back to index.html", `status ${page.status}`);

  const noToken = await request("GET", "/api/gigs");
  expect(noToken.status === 401,
    "api: reachable through nginx, and rejects requests without a token", `status ${noToken.status}`);
  expect(Boolean(noToken.headers["strict-transport-security"]),
    "api: helmet's security headers reach the browser", "HSTS header missing");

  //A new account on each run, so that the test never depends on old data
  const account = {
    name: "Smoke Test",
    email: `smoke-${Date.now()}@example.com`,
    password: "Sm0ke!Test-pass",
    role: "freelancer",
  };
  const registered = await request("POST", "/api/auth/register", { body: account });
  expect(registered.status === 201,
    "api + mongo: a freelancer can register (saved in MongoDB)", `status ${registered.status}: ${registered.text}`);

  const login = await request("POST", "/api/auth/login", {
    body: { email: account.email, password: account.password },
  });
  const token = json(login).token;
  expect(login.status === 200 && typeof token === "string",
    "api + mongo: the new account can log in and receives a JWT", `status ${login.status}`);

  const income = await request("GET", "/api/transactions/income", { token });
  const summary = json(income).data || {};
  //Decimals are compared within a tiny margin, never with ===, because
    //floating point numbers are not always stored exactly
  const close = (value, expected) => typeof value === "number" && Math.abs(value - expected) < 1e-9;
  expect(income.status === 200 && close(summary.taxRate, 0.18) && close(summary.estimatedTax, 0),
    "api: the income summary includes the tax estimate", `status ${income.status}: ${income.text}`);

  console.log("All smoke tests passed.");
}

main().catch((error) => {
  console.error(`  ✘ ${error.message}`);
  process.exit(1);
});
