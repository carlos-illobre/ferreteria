// RF-CF-28, CU-02: «Letra grande»: its switch, the account it goes with, the first paint, and that it changes nothing of the ordinary
// look nor of the phone's.
import { expect, test, type Page, type Response } from "@playwright/test";
import { e2eManagerPhoneToken, e2eManagerToken } from "./e2eSession";
import { frameless, go, screens, windows } from "./keyboardScreens";
import { expectReadable, sizesOf } from "./largeTextMeasure";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const html = "html";
const isSaved = (response: Response): boolean =>
  response.url().endsWith("/api/settings/preferences") && response.request().method() === "POST";

test("RF-CF-28: apagada de entrada; prenderla y apagarla deja todo como estaba, sin volver a cargar", async ({
  page,
}) => {
  await signedIn(page, "/settings", e2eManagerToken);
  const letters = page.getByRole("switch", { name: "Letra grande" });
  await expect(letters).toHaveAttribute("aria-checked", "false");
  await expect(page.locator(html)).not.toHaveAttribute("data-text");
  await page.evaluate(() => void Object.assign(window, { sameNow: true }));
  const before = await sizesOf(page);
  await letters.click();
  await expect(page.locator(html)).toHaveAttribute("data-text", "large");
  await expectReadable(page);
  const saved = page.waitForResponse(isSaved);
  await letters.click();
  await saved;
  await expect(letters).toHaveAttribute("aria-checked", "false");
  expect(await sizesOf(page)).toEqual(before);
  expect(await page.evaluate(() => "sameNow" in window)).toBe(true);
});

test("RF-CF-28: va con la cuenta a otra computadora, y en el celular no cambia nada", async ({
  page,
  browser,
}) => {
  const phone = await phoneContext(browser);
  const small = await phone.newPage();
  await signedIn(small, "/settings", e2eManagerPhoneToken);
  await small.getByText("Cómo se ve").waitFor();
  await expect(small.getByText("Letra grande")).toHaveCount(0);
  await small.goto("/reports");
  await small.getByText("Lo más vendido").waitFor();
  const before = await sizesOf(small);

  await signedIn(page, "/settings", e2eManagerToken);
  const saved = page.waitForResponse(isSaved);
  await page.getByRole("switch", { name: "Letra grande" }).click();
  await saved;

  const { baseURL } = test.info().project.use;
  const elsewhere = await browser.newContext({ baseURL: String(baseURL), serviceWorkers: "block" });
  const other = await elsewhere.newPage();
  await signedIn(other, "/reports", e2eManagerToken);
  await expect(other.locator(html)).toHaveAttribute("data-text", "large");

  await small.reload();
  await small.getByText("Lo más vendido").waitFor();
  await expect(small.locator(html)).toHaveAttribute("data-text", "large");
  expect(await sizesOf(small)).toEqual(before);
  await phone.close();
  await elsewhere.close();
});

test("RF-CF-28: esta computadora ya la conoce: la primera pantalla sale con letra grande, también el ingreso", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("/|ui-text", "large");
    new PerformanceObserver(() =>
      Object.assign(window, { firstText: document.documentElement.dataset["text"] }),
    ).observe({ type: "paint", buffered: true });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Continuar con Google" }).waitFor();
  await expect.poll(() => page.evaluate(() => (window as { firstText?: string }).firstText)).toBe("large");
});

// The account's choice, whatever other tests save for it.
const inLargeText = (page: Page): Promise<unknown> => {
  const look = { isMotionOn: false, palette: "lavender", colorMode: "light", isLargeText: true };
  return page.route("**/api/settings/preferences", (asked) => asked.fulfill({ json: look }));
};

test("RF-CF-28: el menú minimizado se abre encima con sus nombres, sin mover nada, y se cierra al salir", async ({
  page,
}) => {
  await inLargeText(page);
  await go(page, "/reports");
  const menu = page.getByRole("navigation", { name: "Menú" });
  const name = menu.getByText("Ventas del día y caja");
  const title = page.getByRole("heading", { name: "Reportes" });
  const places = async (): Promise<unknown[]> => [
    ...[await title.boundingBox(), await menu.locator("svg").first().boundingBox()],
    await menu.getByRole("button", { name: "Vender" }).locator("svg").boundingBox(),
  ];
  await page.mouse.move(1200, 10);
  await expect(name).toBeHidden();
  const before = await places();
  await page.mouse.move(38, 300);
  await expect(name).toBeVisible();
  expect(await places()).toEqual(before);
  await page.mouse.move(1200, 10);
  await expect(name).toBeHidden();
  // With the keyboard, and out again.
  await menu.getByRole("button", { name: "Agrandar el menú" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(name).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  // Left open with its button, it stays: the screen makes room, as always.
  await menu.getByRole("button", { name: "Agrandar el menú" }).click();
  await page.mouse.move(1200, 10);
  await expect(name).toBeVisible();
  await expect(menu.getByRole("button", { name: "Minimizar el menú" })).toBeVisible();
});

for (const route of Object.keys(screens))
  test(`RF-CF-28: ${route}: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    await inLargeText(page);
    await go(page, route);
    await page.mouse.move(1364, 4);
    await expectReadable(page);
  });

for (const [route, ready] of Object.entries(frameless))
  test(`RF-CF-28: ${route}, sin entrar: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("/|ui-text", "large"));
    await page.goto(route);
    await page.getByText(ready).first().waitFor();
    await expectReadable(page);
  });

for (const [route, button] of windows)
  test(`RF-CF-28: ${route}, «${button}»: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    await inLargeText(page);
    await go(page, route);
    await page.getByRole("button", { name: button }).click();
    await page.getByRole("dialog").waitFor();
    await expectReadable(page);
  });

// RF-VE-01, RF-VE-04: Vender whole at 1366 × 768: search, what is taken, the total and the charge, in sight without scrolling.
test("RF-CF-28: con cuatro productos, Vender muestra el buscador, los renglones, el total y «Cobrar»", async ({
  page,
}) => {
  await inLargeText(page);
  await go(page, "/sell");
  const finder = page.getByPlaceholder("Buscá un producto para sumarlo");
  for (const [at, word] of ["cable", "cinta", "disco", "llave"].entries()) {
    await finder.fill(word);
    await page.getByRole("option").first().click();
    await expect(page.locator("tbody tr")).toHaveCount(at + 1);
  }
  const inSight = [finder, page.locator("tbody tr").first(), page.getByText("Total", { exact: true })];
  for (const one of [...inSight, page.locator("[data-shortcut='sell.charge']")])
    await expect(one).toBeInViewport({ ratio: 0.9 });
  await expectReadable(page);
});
