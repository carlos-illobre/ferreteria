// End-to-end tests (ADR-0046): the production build of the app against the real backend (tests/e2e/server.mjs),
// with the invented data, a fixed clock and a signed-in session. Chromium only (RNF-04), on the computer.
import { defineConfig } from "@playwright/test";
import {
  e2eAnaPhoneToken,
  e2eAnaToken,
  e2eBetoToken,
  e2eBarePhoneToken,
  e2eConfirmedPhoneToken,
  e2eLeavingEmail,
  e2eLeavingPhoneToken,
  e2eOfflineLeaverToken,
  e2eSaleLeaverToken,
  e2eUnknownLeaverToken,
  e2eUnsentLeaverToken,
  e2eOfflineSellerToken,
  e2eCutLeaverToken,
  e2eLoserToken,
  e2eBackToken,
  e2eSlowLeaverToken,
  e2eOwnerEmail,
  e2eOwnerOldPhoneToken,
  e2eOwnerPhoneToken,
  e2eOwnerToken,
  e2eConfirmedToken,
  e2eDemoUrl,
  e2eExpiredToken,
  e2eNoRolesEmail,
  e2eNoRolesToken,
  e2eNow,
  e2eOwnerOnlyEmail,
  e2eOwnerOnlyToken,
  e2ePhoneToken,
  e2ePort,
  e2eAiPacePort,
  e2ePreproductionPort,
  e2eRecoverPort,
  e2eProcessesEditToken,
  e2ePayrollToken,
  e2eAccountantToken,
  e2eIssuerToken,
  e2eCarefulToken,
  e2eManagerPhoneToken,
  e2eManagerToken,
  e2eCarefulPhoneToken,
  e2eReceiptToken,
  e2eProcessesViewToken,
  e2eRemovedPhoneToken,
  e2eRemovedToken,
  e2eToken,
} from "./e2eSession";

// The server of the tests: the real backend on the invented data (server.mjs).
const server = {
  cwd: "../..",
  url: `http://localhost:${e2ePort}/api/health`,
  env: {
    E2E_NOW: e2eNow,
    E2E_TOKEN: e2eToken,
    E2E_PHONE_TOKEN: e2ePhoneToken,
    E2E_BARE_PHONE_TOKEN: e2eBarePhoneToken,
    E2E_REMOVED_TOKEN: e2eRemovedToken,
    E2E_REMOVED_PHONE_TOKEN: e2eRemovedPhoneToken,
    E2E_EXPIRED_TOKEN: e2eExpiredToken,
    E2E_NO_ROLES_TOKEN: e2eNoRolesToken,
    E2E_NO_ROLES_EMAIL: e2eNoRolesEmail,
    E2E_PROCESSES_VIEW_TOKEN: e2eProcessesViewToken,
    E2E_PROCESSES_EDIT_TOKEN: e2eProcessesEditToken,
    E2E_PAYROLL_TOKEN: e2ePayrollToken,
    E2E_ACCOUNTANT_TOKEN: e2eAccountantToken,
    E2E_ISSUER_TOKEN: e2eIssuerToken,
    E2E_CAREFUL_TOKEN: e2eCarefulToken,
    E2E_CAREFUL_PHONE_TOKEN: e2eCarefulPhoneToken,
    E2E_ANA_TOKEN: e2eAnaToken,
    E2E_ANA_PHONE_TOKEN: e2eAnaPhoneToken,
    E2E_BETO_TOKEN: e2eBetoToken,
    E2E_MANAGER_TOKEN: e2eManagerToken,
    E2E_MANAGER_PHONE_TOKEN: e2eManagerPhoneToken,
    E2E_RECEIPT_TOKEN: e2eReceiptToken,
    E2E_OWNER_ONLY_TOKEN: e2eOwnerOnlyToken,
    E2E_OWNER_ONLY_EMAIL: e2eOwnerOnlyEmail,
    E2E_CONFIRMED_TOKEN: e2eConfirmedToken,
    E2E_CONFIRMED_PHONE_TOKEN: e2eConfirmedPhoneToken,
    E2E_LEAVING_EMAIL: e2eLeavingEmail,
    E2E_LEAVING_PHONE_TOKEN: e2eLeavingPhoneToken,
    E2E_SLOW_LEAVER_TOKEN: e2eSlowLeaverToken,
    E2E_OFFLINE_LEAVER_TOKEN: e2eOfflineLeaverToken,
    E2E_UNKNOWN_LEAVER_TOKEN: e2eUnknownLeaverToken,
    E2E_SALE_LEAVER_TOKEN: e2eSaleLeaverToken,
    E2E_LOSER_TOKEN: e2eLoserToken,
    E2E_BACK_TOKEN: e2eBackToken,
    E2E_UNSENT_LEAVER_TOKEN: e2eUnsentLeaverToken,
    E2E_OFFLINE_SELLER_TOKEN: e2eOfflineSellerToken,
    E2E_CUT_LEAVER_TOKEN: e2eCutLeaverToken,
    E2E_OWNER_EMAIL: e2eOwnerEmail,
    E2E_OWNER_TOKEN: e2eOwnerToken,
    E2E_OWNER_PHONE_TOKEN: e2eOwnerPhoneToken,
    E2E_OWNER_OLD_PHONE_TOKEN: e2eOwnerOldPhoneToken,
    E2E_PORT: String(e2ePort),
    // RF-CF-21: the tests' environment.
    BACKUP_ENVIRONMENT: "pruebas",
    // RF-GE-10: the photos are read by the invented reader, as if a provider were chosen.
    AI_READER: "invented",
    // RF-US-13: an invented contact for Privacidad.
    CONTACT_EMAIL: "consultas@ejemplo.com",
    // RF-LP-02 ADR-0049 §4: an invented project for the parser requests, copied at start; GitHub is invented too
    // (server.mjs).
    GITHUB_ISSUES_REPO: "ejemplo/pedidos-de-lectores",
    // RF-US-21: the owner's account, the invented user that already holds both fixed roles: no role changes.
    OWNER_EMAIL: "usuario1@ejemplo.com",
    // RF-US-14: read by the build, like the image's in deploy.yml: «Probar la demo» on Ingreso.
    VITE_PUBLIC_DEMO_URL: e2eDemoUrl,
    // ADR-0060: the build that can go on without internet; the person switches it on (offlineChoice.ts).
    VITE_OFFLINE: "1",
  },
  reuseExistingServer: false,
  timeout: 180_000,
  // Asked to stop, not killed: server.mjs deletes its database.
  gracefulShutdown: { signal: "SIGTERM" as const, timeout: 5000 },
};

export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results/e2e",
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
