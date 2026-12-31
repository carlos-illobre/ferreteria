// RF-CF-28, CU-02: «Letra grande»: its switch, the account it goes with, the first paint, and that it changes nothing of the ordinary
// look nor of the phone's.
import { expect, test, type Response } from "@playwright/test";
import { e2eManagerPhoneToken, e2eManagerToken } from "./e2eSession";
import { go } from "./keyboardScreens";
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

// The first ones: what whoever looks at the numbers, and whoever makes the salaries, uses.
const routes = [
  ...["/reports", "/sales", "/invoices", "/expenses", "/customers", "/customer/:id"],
  ...["/payslips", "/employees", "/business", "/pay-scale", "/pay-missing"],
];
for (const route of routes)
  test(`RF-CF-28: ${route}: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    const look = { isMotionOn: false, palette: "lavender", colorMode: "light", isLargeText: true };
    await page.route("**/api/settings/preferences", (asked) => asked.fulfill({ json: look }));
    await go(page, route);
    await expectReadable(page);
  });
