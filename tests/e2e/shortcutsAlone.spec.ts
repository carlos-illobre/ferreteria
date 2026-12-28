// RF-TE-30, RF-TE-34, RF-TE-36 (ADR-0058 §8): the minimal page in the README of the shortcuts module works on its own,
// as another project would use it: without Ferrebress, its kit nor any framework, with a browser's own keys.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { build, type Rollup } from "vite";

const folder = "src/modules/shortcuts";
const site = "http://notes.example/";

const readme = readFileSync(`${folder}/README.md`, "utf8");
const example = (language: string): string =>
  new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``).exec(readme)?.[1] ?? "";

// The README's main.ts, next to a copy of the module.
const entry = "/main.ts";
const main = {
  name: "readme-example",
  resolveId: (id: string): string | null => (id === entry ? id : null),
  load: (id: string): string | null =>
    id === entry ? example("ts").replaceAll("./shortcuts/", `${resolve(folder)}/`) : null,
};

let script = "";
test.beforeAll(async () => {
  const built = (await build({
    configFile: false,
    logLevel: "error",
    plugins: [main],
    build: { write: false, lib: { entry, formats: ["es"] } },
  })) as Rollup.RollupOutput[];
  script = built[0]?.output[0].code ?? "";
});

test.beforeEach(async ({ page }) => {
  await page.route(`${site}**`, (route) =>
    route.request().url().endsWith("main.ts")
      ? route.fulfill({ contentType: "text/javascript", body: script })
      : route.fulfill({ contentType: "text/html", body: `<!doctype html>${example("html")}` }),
  );
  await page.goto(site, { waitUntil: "load" });
});

const letters = (page: Page) => page.locator("kbd");
const search = (page: Page) => page.getByRole("searchbox");

test("while Alt is held each button shows its letter", async ({ page }) => {
  await page.keyboard.down("Alt");
  await expect(letters(page)).toHaveText(["T", "B", "P", "X"]);
  // Deleting the row takes its letter away.
  await page.keyboard.press("x");
  await expect(page.locator("li")).toHaveCount(0);
  await expect(letters(page)).toHaveText(["T", "B", "P"]);
  await page.keyboard.up("Alt");
  await expect(letters(page)).toHaveCount(0);
});

test("a box gets the cursor and keeps it, and nothing is written in it", async ({ page }) => {
  await page.keyboard.press("Alt+b");
  await expect(search(page)).toBeFocused();
  await page.keyboard.press("Alt+p");
  await expect(page).toHaveTitle("Saved");
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue("");
});

test("a held key acts once", async ({ page }) => {
  await page.keyboard.down("Alt");
  // An even number: if each one acted, it would end as it began.
  for (let i = 0; i < 4; i += 1) await page.keyboard.down("t");
  await expect(page.locator("body")).toHaveClass("dark");
});

test("a window's only protection gets the cursor, and Enter does it", async ({ page }) => {
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div role="dialog"><button data-shortcut="window.main" data-shortcut-ask
        onclick="document.title = 'Deleted'">Delete them all</button></div>`,
    );
  });
  await page.keyboard.press("Alt+p");
  await expect(page.getByRole("button", { name: "Delete them all" })).toBeFocused();
  await expect(page).not.toHaveTitle(/./);
  await page.keyboard.press("Enter");
  await expect(page).toHaveTitle("Deleted");
});
