// RF-TE-02, RF-TE-04, RF-TE-38, CU-24: on every screen, whatever can be clicked is reached with Tab; with the arrows, in
// arrowsReach.spec.ts. A new screen that is not here fails too.
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { missedByTab, watchReach } from "./keyboardReach";
import { elsewhere, frameless, go, screens } from "./keyboardScreens";
import { tabAround, tabThrough, walkAll } from "./keyboardWalks";

test("every screen of the application is here", () => {
  const folder = "src/frontend/app/routes";
  const files = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, "utf8"));
  const routes = files.flatMap((text) => /path: "([^"]+)"/.exec(text)?.[1] ?? []);
  const here = [...Object.keys(screens), ...Object.keys(frameless), ...elsewhere];
  expect(here.sort()).toEqual(routes.sort());
});

for (const route of Object.keys(screens)) {
  test(`${route}: Tab gets to everything that can be clicked`, async ({ page }) => {
    await go(page, route);
    // The computer's screen never goes past the window without scrolling somewhere: what is below would be out of reach.
    // Asked again until the cards have come in: while they do, they are a little bigger.
    const cut = (): Promise<number> =>
      page.locator("[data-screen]").evaluate((screen) => screen.scrollHeight - screen.clientHeight);
    await expect.poll(cut).toBeLessThanOrEqual(1);
    await walkAll(page);
  });
}

for (const [route, ready] of Object.entries(frameless)) {
  test(`${route}: Tab gets to everything that can be clicked`, async ({ page }) => {
    await watchReach(page);
    await page.goto(route);
    await page.getByText(ready).first().waitFor();
    await tabThrough(page);
    expect(await missedByTab(page)).toEqual([]);
  });
}

// RF-TE-08: a window of each kind, opened with the keyboard: Tab goes round inside and gets to all of it.
for (const [route, button] of [
  ["/customers", "Agregar un cliente"],
  ["/sales", "Cargar ventas en papel"],
  ["/sales", "Ver otro día"],
  ["/expenses", "Anotar un costo fijo"],
  ["/count", "Dar de baja unidades"],
  ["/sell", "Reportar un error o una mejora"],
] as const) {
  test(`${route}, «${button}»: Tab gets to everything in the window`, async ({ page }) => {
    await go(page, route);
    await page.getByRole("button", { name: button }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor();
    await tabAround(page);
    expect(await missedByTab(page, "[role=dialog]")).toEqual([]);
  });
}
