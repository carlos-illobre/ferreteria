// End-to-end tests of Recibos de sueldo: the sheet of an issued receipt in full screen (RF-RS-74), with the receipt already open.
import { expect, type Locator, type Page } from "@playwright/test";
import { e2eIssuerToken } from "./e2eSession";
import { payslipSteps } from "./payslipSteps";
import { signedIn } from "./signedIn";

const { button } = payslipSteps;
const small = (page: Page): Locator => page.getByRole("img", { name: /^Recibo N\.º(?!.*, hoja)/ });
const full = (page: Page): Locator => page.getByRole("dialog", { name: /^Recibo N\.º/ });
const pages = (page: Page): Locator => full(page).getByRole("img");
const isFull = (page: Page): Promise<boolean> => page.evaluate(() => document.fullscreenElement !== null);
const scrolled = (page: Page): Promise<number> =>
  pages(page)
    .first()
    .evaluate((picture) => -picture.getBoundingClientRect().top);

const closed = async (page: Page): Promise<void> => {
  await expect(full(page)).toHaveCount(0);
  await expect.poll(() => isFull(page)).toBe(false);
};

// Each way in and each way out.
const checkOpenings = async (page: Page): Promise<void> => {
  // With the sheet moved, it is where it was on closing.
  const box = small(page).locator("xpath=..");
  await box.evaluate((element) => (element.scrollTop = 120));
  await small(page).click();
  await expect(full(page)).toHaveCount(0);
  await small(page).dblclick();
  await expect.poll(() => isFull(page)).toBe(true);
  await page.keyboard.press("Escape");
  await closed(page);
  expect(await box.evaluate((element) => element.scrollTop)).toBe(120);

  await button(page, "Pantalla completa").click();
  await pages(page).first().dblclick();
  await closed(page);
  await expect(button(page, "Pantalla completa")).toBeFocused();

  await page.keyboard.press("Alt+T");
  // RF-TE-08: Tab goes round inside.
  for (let n = 0; n < 4; n += 1) {
    await page.keyboard.press("Tab");
    await expect(full(page).locator(":focus")).toHaveCount(1);
  }
  await button(full(page), "Cerrar").click();
  await closed(page);

  // The arrows on the sheet, and Enter; the browser's own Esc only leaves its full screen.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("[data-marked] img")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect.poll(() => isFull(page)).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await closed(page);
  await expect(page.locator("[data-marked] img")).toBeVisible();
  await page.keyboard.press("Escape");
};

// RF-RS-49: closed, its pictures are gone.
const checkForgotten = async (page: Page): Promise<void> => {
  // As a picture: the site lets no request read it (ADR-0043 §3).
  const isHeld = (address: string): Promise<boolean> =>
    page.evaluate(
      (at) =>
        Object.assign(new Image(), { src: at })
          .decode()
          .then(
            () => true,
            () => false,
          ),
      address,
    );
  const address = String(await pages(page).first().getAttribute("src"));
  expect(await isHeld(address)).toBe(true);
  await page.keyboard.press("Escape");
  await closed(page);
  expect(await isHeld(address)).toBe(false);
};

// As wide as fits and drawn at that size, covered, moved with the keys, and out of the memory.
const checkSheet = async (page: Page): Promise<void> => {
  await page.keyboard.press("Alt+T");
  await expect(pages(page)).toHaveCount(2);
  // How wide it is drawn over how wide it is seen; and how much of the window it leaves: the scroll bar.
  const sizes = (): Promise<number[]> =>
    pages(page)
      .first()
      .evaluate(({ naturalWidth, clientWidth }: HTMLImageElement) => [
        naturalWidth / clientWidth,
        Math.floor((innerWidth - clientWidth) / 20),
      ]);
  await expect.poll(sizes, { timeout: 20_000 }).toEqual([1, 0]);

  await expect(pages(page).first()).toHaveCSS("filter", /^blur/);
  await button(full(page), "Mostrar los importes").click();
  await expect(pages(page).first()).toHaveCSS("filter", "none");
  await page.keyboard.press("Alt+I");
  await expect(pages(page).first()).toHaveCSS("filter", /^blur/);

  await pages(page).first().click();
  const top = await scrolled(page);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => scrolled(page)).toBeGreaterThan(top);
  // On a very busy machine the browser may drop a key.
  await expect(async () => {
    await page.keyboard.press("PageDown");
    await expect.poll(() => scrolled(page), { timeout: 2000 }).toBeGreaterThan(top + 300);
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press("End");
  await expect(pages(page).last()).toBeInViewport();

  await checkForgotten(page);
};

// RF-US-10: something on its way finds the session expired with the sheet open.
const checkExpired = async (page: Page): Promise<void> => {
  let answer = (): void => undefined;
  const asked = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/payslips/**", async (route) => {
    await asked;
    await route.fulfill({ status: 401, json: { code: "no_session", message: "" } });
  });
  await button(page, "Marcar firmado").click();
  await button(page, "Firmado").click();
  await button(page, "Pantalla completa").click();
  await expect(full(page)).toBeVisible();
  answer();
  await expect(page.getByRole("dialog", { name: "Se cerró la sesión" })).toBeVisible();
  await closed(page);
};

type Touch = Record<"x" | "y", number>;

const checkPhone = async (page: Page): Promise<void> => {
  // An iPhone: its browser has no full screen for a page.
  await page.addInitScript(() => Reflect.deleteProperty(Element.prototype, "requestFullscreen"));
  await signedIn(page, "/payslips", e2eIssuerToken);
  await page.getByText("Dora Prueba").first().click();
  await button(page, "Pantalla completa").tap();
  const width = (): Promise<number> =>
    pages(page)
      .first()
      .evaluate((picture) => picture.clientWidth);
  const screen = await page.evaluate(() => innerWidth);
  expect(await width()).toBe(screen);

  const client = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: Touch[]): Promise<unknown> =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  const apart = (by: number): Touch[] => [
    { x: 200 - by, y: 400 },
    { x: 200 + by, y: 400 },
  ];
  await touch("touchStart", apart(40));
  await touch("touchMove", apart(80));
  await touch("touchEnd", []);
  expect(await width()).toBe(screen * 2);
  // The page itself did not grow: «Cerrar» stays at hand.
  expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
  await button(full(page), "Cerrar").tap();
  await expect(full(page)).toHaveCount(0);
  // Two taps open it too, and back closes it and leaves the receipt; closed any other way, back leaves the receipt at once.
  await small(page).tap();
  await small(page).tap();
  await expect(full(page)).toBeVisible();
  await page.goBack();
  await expect(full(page)).toHaveCount(0);
  await expect(button(page, "Pantalla completa")).toBeVisible();
  await page.goBack();
  await expect(page.getByPlaceholder("Buscá")).toBeVisible();
};

export const fullSheet = { checkOpenings, checkSheet, checkExpired, checkPhone };
