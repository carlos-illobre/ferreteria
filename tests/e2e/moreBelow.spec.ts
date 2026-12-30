// docs/ux/lineamientos.md «Scroll»: while there is more below, a small arrow says so and goes down; at the end it goes.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const arrows = (page: Page): Locator => page.locator("[data-more-below] > span").locator("visible=true");

const edgesOf = (one: Locator): Promise<{ top: number; bottom: number }> =>
  one.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });

// How much is left under the edge of the box of the arrow «hint», at rest: not the same twice while it still moves.
const leftUnder = async (hint: Locator): Promise<number> => {
  const left = (): Promise<number> =>
    hint.evaluate((element) => {
      const box = element.previousElementSibling as HTMLElement;
      return Math.round(box.scrollHeight - box.scrollTop - box.clientHeight);
    });
  let before = -1;
  await expect
    .poll(
      async () => {
        const was = before;
        before = await left();
        return before === was;
      },
      { intervals: [200] },
    )
    .toBe(true);
  return before;
};

// Tap by tap to the end: while more than the hint itself is left, the arrow is there and goes down.
const goDown = async (hint: Locator): Promise<void> => {
  let left = await leftUnder(hint);
  expect(left).toBeGreaterThan(0);
  for (let taps = 0; taps < 20 && left > 80; taps += 1) {
    await hint.locator("> span").click();
    const now = await leftUnder(hint);
    expect(now).toBeLessThan(left);
    left = now;
  }
  expect(left).toBeLessThanOrEqual(80);
  await hint.evaluate((element) => element.previousElementSibling?.scrollBy(0, 200));
  await expect(hint).toBeHidden();
};

test("lineamientos «Scroll»: en la compu, los parámetros de Administración, hasta el final", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  // The parameters are the only box with something to type in.
  await goDown(page.locator("div:has(input) + [data-more-below]"));
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 640 } });

  test("lineamientos «Scroll»: la pantalla y una hoja, sin tapar la barra de abajo", async ({ page }) => {
    await signedIn(page, "/settings");
    await expect(arrows(page)).toHaveCount(1);
    // Under the screen comes the bar, which stays free.
    const [arrow, bar] = await Promise.all([
      edgesOf(arrows(page)),
      edgesOf(page.getByRole("navigation", { name: "Menú" })),
    ]);
    expect(arrow.bottom).toBeLessThanOrEqual(bar.top);
    await goDown(page.locator("div:has(h1) + [data-more-below]"));
  });
});

// The arrow over something to press, or a button seen whole under the fade, at the point where the page is.
const wrongs = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const pressed = "a[href], button, input, select, textarea, summary, label, [role=button]";
    const rows = "[data-row], [role=option], [role=menuitem]";
    const isOver = (one: DOMRect, other: DOMRect): boolean =>
      [one.left < other.right, one.right > other.left, one.top < other.bottom, one.bottom > other.top].every(
        Boolean,
      );
    const wrongsOf = (hint: Element): string[] => {
      const box = hint.previousElementSibling as HTMLElement;
      const arrow = (hint.firstElementChild as HTMLElement).getBoundingClientRect();
      const edge = box.getBoundingClientRect().bottom - box.clientTop;
      const fade = parseFloat(getComputedStyle(hint, "::before").height);
      const isFaded = ({ bottom }: DOMRect): boolean =>
        fade > 12 && bottom <= edge && bottom > edge - fade + 1;
      return [...box.querySelectorAll(pressed)]
        .map((one) => ({ one, at: one.getBoundingClientRect() }))
        .filter(({ one, at }) => at.width > 0 && !one.matches(rows))
        .filter(({ at }) => (arrow.width > 0 && isOver(arrow, at)) || isFaded(at))
        .map(({ one }) => one.getAttribute("aria-label") ?? one.textContent);
    };
    return [...document.querySelectorAll("[data-more-below]")]
      .filter((hint) => getComputedStyle(hint).visibility === "visible")
      .flatMap(wrongsOf);
  });

const screens = [
  "/sell",
  "/anomalies",
  "/admin",
  "/secrets",
  "/settings",
  "/roles",
  "/catalog",
  "/shortcuts",
];
const devices = [
  ["la compu", { width: 1366, height: 768 }],
  ["el celular", { width: 390, height: 640 }],
] as const;

for (const [device, viewport] of devices)
  test.describe(`en ${device}`, () => {
    test.use({ viewport });

    for (const screen of screens)
      test(`lineamientos «Scroll»: nunca tapa lo que se toca, ${screen}`, async ({ page }) => {
        await signedIn(page, screen);
        await expect(page.getByRole("heading").first()).toBeVisible();
        await page.waitForLoadState("networkidle");
        for (let step = 0; step < 12; step += 1) {
          await expect.poll(() => wrongs(page)).toEqual([]);
          // Every box goes down a little, by a step that falls on different places of the buttons.
          await page.evaluate(() => {
            for (const hint of document.querySelectorAll("[data-more-below]"))
              hint.previousElementSibling?.scrollBy(0, 57);
          });
        }
      });
  });

test.describe("en una compu con la ventana baja", () => {
  test.use({ viewport: { width: 1366, height: 600 } });

  test("lineamientos «Scroll»: la sección abierta del menú, a la vista", async ({ page }) => {
    await signedIn(page, "/settings");
    const menu = page.getByRole("navigation", { name: "Menú" });
    await expect(menu.getByRole("button", { name: "Configuración" })).toBeInViewport({ ratio: 1 });
  });

  test("lineamientos «Scroll»: en Vender, la factura, el cliente y «Cobrar», a la vista", async ({
    page,
  }) => {
    await signedIn(page, "/sell");
    for (const name of [/^Cliente de mostrador/, /^Cobrar/])
      await expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("radio", { name: "Factura A" })).toBeInViewport({ ratio: 1 });
  });
});

test("lineamientos «Qué va en el menú»: con todo abierto, el menú entra entero en 768 de alto", async ({
  page,
}) => {
  await signedIn(page, "/settings");
  const menu = page.getByRole("navigation", { name: "Menú" });
  for (const name of ["Vender", "Administración", "Configuración"])
    await expect(menu.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
});
