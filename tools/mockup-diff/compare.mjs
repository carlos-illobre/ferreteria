// ADR-0010 (provisional): compares one screen of the app with the same screen of the desktop mockup,
// pixel by pixel, at 1366 × 768, in light and dark. Usage:
//   pnpm mockup-diff --screen sell [--case normal] [--route /sell] [--app http://localhost:5173]
// The app must be running (pnpm dev). Writes the captures and a diff image to tools/mockup-diff/out/.
// Exits with 1 when a pixel differs by more than 2 in any channel.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PNG } from "pngjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const TOLERANCE = 2;
const VIEWPORT = { width: 1366, height: 768 };
// Injected in both captures: hides the review tools of the mockup (the mockup itself is not
// modified) and freezes every animation and transition in its final state.
const CAPTURE_CSS = `
  .mock-states, .mock-states-tab, .fb-switch { display: none !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
`;

const { values } = parseArgs({
  options: {
    screen: { type: "string" },
    case: { type: "string" },
    route: { type: "string" },
    app: { type: "string", default: "http://localhost:5173" },
    modes: { type: "string", default: "light,dark" },
    out: { type: "string", default: "tools/mockup-diff/out" },
  },
});
if (!values.screen) {
  console.error("Falta --screen (por ejemplo: --screen sell).");
  process.exit(2);
}

const query = values.case ? `?case=${encodeURIComponent(values.case)}` : "";
const mockupUrl = `file://${resolve("docs/ux/maqueta/desktop", values.screen, "index.html")}${query}`;
const appUrl = `${values.app}${values.route ?? `/${values.screen}`}${query}`;
const name = `${values.screen}${values.case ? `-${values.case}` : ""}`;

const capture = async (browser, url, mode) => {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    colorScheme: mode,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: CAPTURE_CSS });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const png = PNG.sync.read(await page.screenshot());
  await context.close();
  return { png, errors };
};

const compare = (a, b) => {
  const diff = new PNG({ width: a.width, height: a.height });
  let count = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const delta = Math.max(...[0, 1, 2].map((c) => Math.abs(a.data[i + c] - b.data[i + c])));
    const isDifferent = delta > TOLERANCE;
    if (isDifferent) count += 1;
    const gray = 190 + Math.round((a.data[i] + a.data[i + 1] + a.data[i + 2]) / 12);
    diff.data.set(isDifferent ? [255, 0, 80, 255] : [gray, gray, gray, 255], i);
  }
  return { count, diff };
};

mkdirSync(values.out, { recursive: true });
const browser = await chromium.launch();
let failed = false;
for (const mode of values.modes.split(",")) {
  const mockup = await capture(browser, mockupUrl, mode);
  const app = await capture(browser, appUrl, mode);
  const { count, diff } = compare(mockup.png, app.png);
  for (const [kind, png] of [
    ["maqueta", mockup.png],
    ["app", app.png],
    ["diff", diff],
  ]) {
    writeFileSync(join(values.out, `${name}-${mode}-${kind}.png`), PNG.sync.write(png));
  }
  const errors = [...mockup.errors.map((e) => `maqueta: ${e}`), ...app.errors.map((e) => `app: ${e}`)];
  console.log(
    `${name} ${mode}: ${count} píxeles distintos${errors.length ? ` · errores: ${errors.join(" | ")}` : ""}`,
  );
  failed ||= count > 0 || app.errors.length > 0;
}
await browser.close();
process.exit(failed ? 1 : 0);
