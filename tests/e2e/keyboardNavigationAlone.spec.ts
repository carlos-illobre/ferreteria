// RF-TE-30, RF-TE-34, RF-TE-36 (ADR-0058 §8): the example in the README of the keyboard-navigation module works on its
// own, as another project would use it: a page without Ferrebress, its kit nor any framework, with a browser's own keys.
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { build, type Rollup } from "vite";

const folder = "src/modules/keyboard-navigation";
const site = "http://notes.example/";

const readme = readFileSync(`${folder}/README.md`, "utf8");
const example = /```html\n([\s\S]*?)```/.exec(readme)?.[1] ?? "";

// Each file by its name: the two the example asks for, and what they share.
let scripts = new Map<string, string>();
test.beforeAll(async () => {
  const built = (await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      lib: {
        entry: ["startNavigation", "moreItems"].map((name) => `${folder}/client/${name}.ts`),
        formats: ["es"],
      },
    },
  })) as Rollup.RollupOutput[];
  scripts = new Map(
    built[0]?.output.flatMap((file) => (file.type === "chunk" ? [[file.fileName, file.code] as const] : [])),
  );
});

const open = async (page: Page): Promise<void> => {
  await page.route(`${site}**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.endsWith(".js"))
      return route.fulfill({
        contentType: "text/javascript",
        body: scripts.get(pathname.split("/").at(-1) ?? "") ?? "",
      });
    if (pathname.endsWith(".css")) return route.fulfill({ path: `${folder}/client/mark.css` });
    return route.fulfill({ contentType: "text/html", body: example });
  });
  await page.goto(site);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
};

const press = async (page: Page, ...keys: string[]): Promise<void> => {
  for (const key of keys) await page.keyboard.press(key);
};

test("the arrows walk the notes while the cursor writes in the box", async ({ page }) => {
  await open(page);
  const find = page.getByRole("searchbox", { name: "Find" });
  await find.focus();
  await press(page, "ArrowDown", "ArrowDown");
  await expect(find).toBeFocused();
  await expect(page.locator("[data-marked]")).toContainText("Second note");
  const row = await page.locator("[data-marked]").boundingBox();
  const frame = page.locator("[data-mark-box]");
  await expect
    .poll(async () => Math.round((await frame.boundingBox())?.y ?? 0))
    .toBe(Math.round((row?.y ?? 0) + 2));
  await expect(find).toHaveAttribute("aria-activedescendant", /./);
  await page.keyboard.type("a");
  await expect(find).toHaveValue("a");
  await expect(frame).toHaveCount(0);
});

test("one Enter does one thing, once, though it is held and a button has the cursor", async ({ page }) => {
  await open(page);
  await page.locator("#add").focus();
  await press(page, "ArrowDown");
  for (let i = 0; i < 4; i += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.locator("#log")).toHaveText("First note.");
});

test("a held Enter presses a button once", async ({ page }) => {
  await open(page);
  await page.locator("#add").focus();
  for (let i = 0; i < 4; i += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.locator("#log")).toHaveText("Add.");
});

test("to the menu, where a letter alone chooses, and back to the box", async ({ page }) => {
  await open(page);
  await page.getByRole("searchbox").focus();
  await press(page, "Alt+0");
  await expect(page.locator("body")).toHaveClass("shows-letters");
  await expect(page.locator("[data-marked]")).toHaveText("Notes");
  await press(page, "Escape");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("«more» of the marked note, by letter and with Tab inside it", async ({ page }) => {
  await open(page);
  await page.getByRole("searchbox").focus();
  await press(page, "ArrowDown", "Alt+.");
  const menu = page.getByRole("menu");
  await expect(menu.locator("[data-marked]")).toHaveText("Copy (C)");
  await press(page, "Tab", "Tab", "Tab");
  await expect(menu.getByRole("button", { name: "Copy" })).toBeFocused();
  await press(page, "d");
  await expect(menu).toHaveCount(0);
  await expect(page.locator("#log")).toHaveText("Delete.");
});
