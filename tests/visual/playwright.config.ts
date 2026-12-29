// Visual regression tests: screenshots of the approved app (ADR-0015), against the production build in mocks
// mode (ADR-0046).
import { defineConfig } from "@playwright/test";
import { offlinePort, publicDemoPort, visualPort as PORT } from "./publicDemoPort";

// VISUAL_PORT: to run several suites at once on one machine (the public demo and the offline build take the next two).

export default defineConfig({
  testDir: ".",
  // tests/visual/__screenshots__/<screen>-<state>-<device>-<mode>.png (the name comes from shot()).
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  outputDir: "../../test-results/visual",
  reporter: process.env["CI"]
    ? [["html", { open: "never", outputFolder: "../../playwright-report" }], ["list"]]
    : "list",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: 0,
  expect: { toHaveScreenshot: { maxDiffPixels: 50 } },
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: "chromium",
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    // The same text rendering on every Linux host (this container and CI's Playwright image):
    // no font hinting, no subpixel text, no GPU, sRGB.
    launchOptions: {
      args: [
        "--font-render-hinting=none",
        "--disable-font-subpixel-positioning",
        "--disable-lcd-text",
        "--disable-gpu",
        "--force-color-profile=srgb",
      ],
    },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 768 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  // Always a fresh build: a server left running could serve an old one. Two previews of one project at once need
  // --bypass-lock.
  webServer: [
    {
      command: `pnpm build:mocks && pnpm exec vite preview --bypass-lock --port ${PORT} --strictPort`,
      cwd: "../..",
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    // RF-US-14: the GitHub Pages build, with the public demo's flag as frontend-pages.yml sets it, in its own folder.
    {
      command:
        `pnpm build:mocks --outDir ../../dist/public-demo --emptyOutDir && ` +
        `pnpm exec vite preview --bypass-lock --outDir ../../dist/public-demo --port ${publicDemoPort} --strictPort`,
      cwd: "../..",
      env: { VITE_PUBLIC_DEMO: "1" },
      url: `http://localhost:${publicDemoPort}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    // CU-25: the build that can go on without internet (offline.spec.ts).
    {
      command:
        `pnpm build:mocks --outDir ../../dist/offline --emptyOutDir && ` +
        `pnpm exec vite preview --bypass-lock --outDir ../../dist/offline --port ${offlinePort} --strictPort`,
      cwd: "../..",
      env: { VITE_OFFLINE: "1" },
      url: `http://localhost:${offlinePort}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
