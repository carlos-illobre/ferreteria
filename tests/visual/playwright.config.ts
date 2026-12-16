// Visual regression tests: screenshots of the approved app (ADR-0015), against the production build in mocks
// mode (ADR-0046).
import { defineConfig } from "@playwright/test";

// VISUAL_PORT: to run several suites at once on one machine.
const PORT = Number(process.env["VISUAL_PORT"] ?? 4321);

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
  webServer: {
    command: `pnpm build:mocks && pnpm exec vite preview --port ${PORT} --strictPort`,
    cwd: "../..",
    url: `http://localhost:${PORT}`,
    // Always a fresh build: a server left running could serve an old one.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
