// RF-CF-28, RF-VE-05: «Cargar ventas en papel» with «Letra grande» and the browser's zoom, empty, with a page cut and with it read: every box of a sale
// apart from the others, its hint whole and the product with room to be read.
import { expect, test, type Locator } from "@playwright/test";
import { go } from "./keyboardScreens";
import { expectReadable, inLargeText } from "./largeTextMeasure";
import { atEveryZoom } from "./zooms";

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
  await inLargeText(page);
  await go(page, "/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
  const sheet = page.getByRole("dialog", { name: "Cargar ventas en papel" });
  const whole = async (): Promise<void> => {
    await expectReadable(page);
    expect(await badBoxes(sheet)).toEqual([]);
    const product = sheet.getByRole("combobox", { name: "Buscá el producto" }).first();
    expect((await product.boundingBox())?.width ?? 0).toBeGreaterThan(180);
  };
  await atEveryZoom(page, whole);
  await page.setViewportSize({ width: 1366, height: 768 });
  // Cut after its first line.
  await page.route(
    "**/api/sales/readNotebook",
    async (route) => {
      const answer = await route.fetch({ headers: { ...route.request().headers(), accept: "*/*" } });
      const [element] = (await answer.json()).document.lines;
      const body = JSON.stringify({ code: "reading_incomplete", message: "" });
      const events = [{ told: { stage: "element", element, count: 1 } }, { answer: { status: 502, body } }];
      await route.fulfill({
        contentType: "text/event-stream",
        body: events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
      });
    },
    { times: 1 },
  );
  await sheet.getByRole("button", { name: "Sacarle una foto al cuaderno" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto al cuaderno" });
  await camera.locator("input[type=file]").setInputFiles("src/frontend/features/login/assets/local.jpg");
  await expect(sheet.getByText("Se cortó: pueden faltar ventas")).toBeVisible();
  await atEveryZoom(page, async () => {
    await whole();
    for (const name of ["Dejar lo leído", "Reintentar"])
      await expect(sheet.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
  });
  await page.setViewportSize({ width: 1366, height: 768 });
  await sheet.getByRole("button", { name: "Reintentar" }).click();
  await expect(sheet.getByText(/^Se leyeron 3 ventas/)).toBeVisible();
  await sheet.getByRole("button", { name: "Otro producto en esta venta" }).first().click();
  await atEveryZoom(page, whole);
});
