import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

//I'm re-using the backend's self-signed certificate (created with `npm run cert` in
//the project root) so that the frontend is also served over HTTPS
const here = path.dirname(fileURLToPath(import.meta.url));
const keyPath = path.resolve(here, "../ssl/key.pem");
const certPath = path.resolve(here, "../ssl/cert.pem");
const hasCert = fs.existsSync(keyPath) && fs.existsSync(certPath);

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    https: hasCert
      ? { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) }
      : undefined,

      //the browser calls /api on the SAME origin as the page, and
      // Vite forwards it to the Express backend
      proxy: {
        "/api": {
          target: hasCert ? "https://localhost:5000" : "http://localhost:5000",
          changeOrigin: true,
          // Trust exactly our own self-signed certificate rather than turning
          // certificate checking off with `secure: false`
          agent: hasCert
            ? new https.Agent({ ca: fs.readFileSync(certPath) })
            : undefined,
        },
      },
    },
    preview: {
      port: 4173,
      headers: {
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; " +
          "connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; " +
          "form-action 'self'; frame-ancestors 'none'",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },

  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/tests/setup.js",
    execArgv: ["--no-experimental-webstorage"],

    //our tests always run against the mock API, so they are fast and do not
    // need the backend to be running
    env: { VITE_USE_MOCK: "true" },
  },
});