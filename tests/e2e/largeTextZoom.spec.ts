// RF-CF-28: «Letra grande» with the browser's zoom, in what a screen only shows after a tap: nothing cut, and everything reached.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { go } from "./keyboardScreens";
import { expectReadable, inLargeText } from "./largeTextMeasure";
import { expectReachable } from "./largeTextReach";
import { atEveryZoom, zooms } from "./zooms";

const biggest = { width: 911, height: 433 };
const openLarge = async (page: Page, route: string): Promise<void> => {
  await inLargeText(page);
  await go(page, route);
};
const expectWhole = async (page: Page): Promise<void> => {
  await expectReadable(page);
  await expectReachable(page);
};
const boxOf = async (one: Locator): Promise<{ x: number; y: number; width: number; height: number }> =>
  (await one.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };

test("RF-CF-28, RF-VE-04: Vender con productos: el precio, el importe y «Sacar» entran con cada zoom", async ({
  page,
}) => {
  await openLarge(page, "/sell");
  const finder = page.getByPlaceholder("Buscá un producto para sumarlo");
  for (const word of ["adhesivo", "cable", "llave"]) {
    await finder.fill(word);
    await page.getByRole("option").first().click();
  }
  const line = page.locator("tbody tr").first();
  await line.getByText("300%", { exact: true }).click();
  await expect(line.getByText("Ganancia 300 %")).toBeVisible();
  await atEveryZoom(page, async () => {
    await expectWhole(page);
    const [name, amount] = ["Efectivo", /^\$/].map((text) =>
      page.locator("[data-shortcut='sell.payment']").getByText(text),
    );
    const [left, right] = [await boxOf(name), await boxOf(amount)];
    expect(left.x + left.width <= right.x || left.y + left.height <= right.y).toBe(true);
  });
  await page.locator("tbody tr").last().getByText("Otro", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Usar" })).toBeInViewport({ ratio: 1 });
});

for (const [route, name] of [
  ["/orders", "Lista"],
  ["/invoices", "Lista"],
  ["/reports", "El negocio"],
  ["/users", "usuario2@ejemplo.com"],
  ["/roles", "Mostrador"],
] as const)
  test(`RF-CF-28: ${route}, «${name}»: nada cortado con cada zoom`, async ({ page }) => {
    await openLarge(page, route);
    await page.locator("[data-screen], header").getByText(name, { exact: true }).first().click();
    await atEveryZoom(page, () => expectWhole(page));
  });

// Of the sheet's boxes, the ones over another one of their sale, and the ones whose hint does not fit.
const badBoxes = (sheet: Locator): Promise<string[]> =>
  sheet.evaluate((window) => {
    const name = (one: Element): string =>
      one.getAttribute("aria-label") ?? one.getAttribute("placeholder") ?? "";
    const isOver = (a: Element, b: Element): boolean => {
      const [one, other] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
      const width = Math.min(one.right, other.right) - Math.max(one.left, other.left);
      return width > 1 && Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) > 1;
    };
    return [...window.querySelectorAll("[id^=paper-sale-]")].flatMap((sale) => {
      const boxes = [...sale.querySelectorAll("input, button")];
      const over = boxes.filter((a) => boxes.some((b) => a !== b && isOver(a, b)));
      const tight = [...sale.querySelectorAll("input")].filter(
        (one) => !one.value && one.scrollWidth > one.clientWidth,
      );
      return [
        ...over.map((one) => `encimada: ${name(one)}`),
        ...tight.map((one) => `no entra: ${name(one)}`),
      ];
    });
  });

test("RF-CF-28, RF-VE-05: «Cargar ventas en papel» con la hoja leída: cada venta entera con cada zoom", async ({
  page,
}) => {
  await openLarge(page, "/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
  const sheet = page.getByRole("dialog", { name: "Cargar ventas en papel" });
  const whole = async (): Promise<void> => {
    await expectReadable(page);
    expect(await badBoxes(sheet)).toEqual([]);
    const product = sheet.getByRole("combobox", { name: "Buscá el producto" }).first();
    expect((await boxOf(product)).width).toBeGreaterThan(180);
  };
  await atEveryZoom(page, whole);
  await page.setViewportSize({ width: 1366, height: 768 });
  await sheet.getByRole("button", { name: "Sacarle una foto al cuaderno" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto al cuaderno" });
  await camera.locator("input[type=file]").setInputFiles("src/frontend/features/login/assets/local.jpg");
  await expect(sheet.getByText(/^Se leyeron 3 ventas/)).toBeVisible();
  await sheet.getByRole("button", { name: "Otro producto en esta venta" }).first().click();
  await atEveryZoom(page, whole);
});

test("RF-CF-28: los importes de las tarjetas de arriba quedan dentro de la suya", async ({ page }) => {
  await inLargeText(page);
  for (const route of ["/invoices", "/expenses", "/reports"]) {
    await go(page, route);
    await atEveryZoom(page, async () => {
      const out = await page.locator("[data-screen]").evaluate(
        (screen) =>
          [...screen.querySelectorAll("[class*=_stat_] [class*=_value_]")].filter((value) => {
            const card = value.closest("[class*=_stat_]") ?? value;
            return value.scrollWidth + value.getBoundingClientRect().x > card.getBoundingClientRect().right;
          }).length,
      );
      expect(out).toBe(0);
    });
  }
});

test("RF-CF-28, RF-IN-10: en Inventario se llega al último de «Contados hoy»", async ({ page }) => {
  await openLarge(page, "/count");
  await page.getByText("12:00").last().scrollIntoViewIfNeeded();
  await atEveryZoom(page, async () => {
    const last = page.getByText("12:00").last();
    await last.hover();
    await expect(last).toBeInViewport({ ratio: 1 });
  });
});

test("RF-CF-28, RF-GE-19: al sacar una foto o escanear, la cámara y el disparador se ven enteros", async ({
  page,
}) => {
  await openLarge(page, "/count");
  await page
    .getByRole("button", { name: /^Sacarle una foto a/ })
    .first()
    .click();
  const [camera, shutter] = [page.locator("video"), page.getByRole("button", { name: "Sacar la foto" })];
  await atEveryZoom(page, async () => {
    await expect(camera).toBeInViewport({ ratio: 1 });
    await expect(shutter).toBeInViewport({ ratio: 1 });
    expect((await boxOf(camera)).width).toBeGreaterThan(220);
    await expectReachable(page);
  });
  await page.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("button", { name: "Escanear" }).first().click();
  await atEveryZoom(page, () => expect(camera).toBeInViewport({ ratio: 1 }));
});

test("RF-CF-28: una ayuda más alta que la ventana se corre hasta el final", async ({ page }) => {
  await page.setViewportSize(biggest);
  await openLarge(page, "/orders");
  await page.locator("[data-screen]").getByRole("button", { name: "Ayuda" }).first().click();
  const last = page.getByRole("dialog").locator("p, li").last();
  await last.hover();
  await expect(last).toBeInViewport({ ratio: 1 });
});

test("RF-CF-28, RF-CF-02: en Parámetros se lee entero el número que va con «versiones»", async ({ page }) => {
  await openLarge(page, "/admin");
  await page.getByText("Procesos", { exact: true }).last().click();
  const box = page.getByRole("textbox", { name: "Versiones anteriores que se guardan" });
  await atEveryZoom(page, async () =>
    expect(await box.evaluate((one: HTMLInputElement) => one.scrollWidth - one.clientWidth)).toBe(0),
  );
});

test("RF-CF-28, ADR-0009: con las pestañas en dos renglones, la pintada es la elegida", async ({ page }) => {
  await page.setViewportSize(zooms[2] ?? biggest);
  await openLarge(page, "/users");
  const tab = page.getByRole("tab", { selected: true });
  await expect
    .poll(async () => {
      const [ink, chosen] = [await boxOf(page.locator("[data-tabs] [data-ink]")), await boxOf(tab)];
      return Math.abs(ink.x - chosen.x) + Math.abs(ink.y - chosen.y) + Math.abs(ink.width - chosen.width);
    })
    .toBeLessThan(2);
});
