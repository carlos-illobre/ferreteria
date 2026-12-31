// RF-TE-44, CU-24: every screen opens with the cursor in its main box, ready to write; without one, the arrows start at once.
import { expect, type Page, test } from "@playwright/test";
import { go, screens } from "./keyboardScreens";
import { marked, press } from "./keyboardSteps";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const withCursor = (page: Page): Promise<string> =>
  page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "nowhere");
const isInBox = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.activeElement?.matches("input, textarea") ?? false);

for (const [route, { main }] of Object.entries(screens))
  test(`${route}: ${main ? `the cursor is in «${main}»` : "no box has the cursor, and an arrow marks"}`, async ({
    page,
  }) => {
    await go(page, route);
    if (main) return expect.poll(() => withCursor(page)).toBe(main);
    expect(await isInBox(page)).toBe(false);
    await press(page, "ArrowRight");
    await expect(marked(page)).toHaveCount(1);
  });

test("from the menu, with the mouse, and coming back: what was written is selected", async ({ page }) => {
  await go(page, "/sell");
  await page.locator("[data-letters]").getByRole("button", { name: "Mercadería" }).click();
  await expect.poll(() => withCursor(page)).toBe(screens["/count"]?.main);
  await page.goBack();
  await expect.poll(() => withCursor(page)).toBe(screens["/sell"]?.main);
});

test("the data comes late: who is doing something else keeps the cursor", async ({ page }) => {
  let answer = (): void => undefined;
  const late = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/customers**", async (route) => {
    await late;
    await route.continue();
  });
  await signedIn(page, "/customers");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await press(page, "Alt+0");
  answer();
  await page.getByPlaceholder("Buscá un cliente por nombre").waitFor();
  await expect(marked(page)).toHaveAccessibleName("Clientes");
  expect(await isInBox(page)).toBe(false);
});

test("on the phone no box has the cursor: its keyboard does not come up by itself", async ({ browser }) => {
  const context = await phoneContext(browser);
  const page = await context.newPage();
  for (const route of ["/sell", "/catalog", "/customers"]) {
    await signedIn(page, route);
    await page.locator("input").first().waitFor();
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    expect(await isInBox(page), route).toBe(false);
  }
  await context.close();
});
