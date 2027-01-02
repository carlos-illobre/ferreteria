// End-to-end tests (ADR-0046): the production build of the app against the real backend (tests/e2e/server.mjs),
// with the invented data, a fixed clock and a signed-in session. Chromium only (RNF-04), on the computer.
import { defineConfig } from "@playwright/test";
import { e2ePort, e2eAiPacePort, e2ePreproductionPort, e2eRecoverPort } from "./e2eSession";
import { server } from "./webServer";

export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results/e2e",
  // ADR-0067 §5: the specs that import a list need it.
  globalSetup: "../../tools/python/tellMissing.ts",
  reporter: process.env["CI"]
    ? [["html", { open: "never", outputFolder: "../../playwright-report" }], ["list"]]
    : "list",
  forbidOnly: Boolean(process.env["CI"]),
  retries: 0,
  // One server and one database for the whole run: one test at a time, each creating what it checks.
  workers: 1,
  use: {
    baseURL: `http://localhost:${e2ePort}`,
    browserName: "chromium",
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    viewport: { width: 1366, height: 768 },
    // Without animations, as the app is for whoever asks their device for it: a press never falls on something that is still
    // coming in. How they look is the visual tests' and each piece's.
    contextOptions: { reducedMotion: "reduce" },
    // The service worker would answer from its cache instead of the server under test.
    serviceWorkers: "block",
    trace: "retain-on-failure",
    // A screen that opens the camera gets Chromium's made-up one, without asking (ADR-0035).
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  },
  webServer: [
    { ...server, command: "pnpm exec vite build && node tests/e2e/server.mjs" },
    // RF-CF-21: the same build and data as preproduction's installation (its own database), on the next port; only
    // preproduction.spec.ts opens it.
    // And aiModel.spec.ts: there the photos are read by the model it chooses, never by the invented reader. The tests
    // start once both are up, after the build.
    {
      ...server,
      command: "node tests/e2e/server.mjs",
      url: `http://localhost:${e2ePreproductionPort}/api/health`,
      env: {
        ...server.env,
        E2E_PORT: String(e2ePreproductionPort),
        E2E_AI_PACE_PORT: String(e2eAiPacePort),
        BACKUP_ENVIRONMENT: "preproduccion",
        AI_READER: "",
      },
    },
    // RF-CF-33: one that ends and starts again; only recover.spec.ts opens it.
    {
      ...server,
      command: "node tests/e2e/recoverServer.mjs",
      url: `http://localhost:${e2eRecoverPort}/api/health`,
      env: {
        ...server.env,
        E2E_PORT: String(e2eRecoverPort),
        BACKUP_APP: "ferrebress",
        // Invented: with them the copies are configured, and no Google Drive is ever connected.
        GOOGLE_CLIENT_ID: "cliente-inventado",
        GOOGLE_CLIENT_SECRET: "secreto-inventado",
      },
    },
  ],
});
