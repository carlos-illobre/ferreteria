// ADR-0009, docs/ux/lineamientos.md «Poco lugar»: the ordinary look in the window a small computer has with the browser's zoom
// at 110, 125 and 150 %: on every screen no text is cut and there is no horizontal bar; what does not fit in height scrolls.
import { expect, test } from "@playwright/test";
import { go, screens } from "./keyboardScreens";
import { expectWhole } from "./largeTextMeasure";
import { manyScrews } from "./manyScrews";

const zooms = [
  { zoom: "110 %", width: 1242, height: 590 },
  { zoom: "125 %", width: 1093, height: 520 },
  { zoom: "150 %", width: 911, height: 433 },
];

for (const route of Object.keys(screens))
  test(`lineamientos «Poco lugar»: ${route} con zoom: nada cortado ni con barra horizontal`, async ({
    page,
  }) => {
    await go(page, route);
    for (const { zoom, width, height } of zooms)
      await test.step(zoom, async () => {
        await page.setViewportSize({ width, height });
        await page.mouse.move(width - 2, 4);
        await expectWhole(page);
      });
  });

test("lineamientos «Poco lugar»: el menú arranca minimizado, y con su botón queda abierto", async ({
  page,
}) => {
  await go(page, "/sales");
  const [smaller, bigger] = ["Minimizar el menú", "Agrandar el menú"].map((name) =>
    page.getByRole("button", { name }),
  );
  await expect(smaller).toBeVisible();
  await page.setViewportSize({ width: 1093, height: 520 });
  await bigger.click();
  await expect(smaller).toBeVisible();
});

test("lineamientos «Poco lugar» y «Scroll»: en una ventana baja, Reportes se corre entero y lo dice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1093, height: 520 });
  await go(page, "/reports");
  const arrow = page.locator("[data-screen] + [data-more-below] > span");
  await expect(arrow).toBeVisible();
  await page.locator("[data-screen]").evaluate((screen) => screen.scrollBy(0, 1000));
  await expect(page.getByRole("button", { name: "Contar", exact: true })).toBeInViewport({ ratio: 1 });
  await expect(arrow).toBeHidden();
});

test("lineamientos «Poco lugar», CU-06: con un producto elegido, Productos y su ficha entran", async ({
  page,
}) => {
  await manyScrews(page, " de cabeza fresada", "Distribuidora Inventada del Sur");
  await go(page, "/catalog");
  await page.getByPlaceholder("Buscá por nombre, marca o código").fill("tornillo inventado");
  await page.getByText("Tornillo inventado 000").click();
  await page.getByRole("button", { name: "Ver la ficha completa" }).waitFor();
  for (const { zoom, width, height } of zooms)
    await test.step(zoom, async () => {
      await page.setViewportSize({ width, height });
      await expectWhole(page);
    });
});
