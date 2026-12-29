// docs/ux/lineamientos.md «Scroll»: while there is more below, a small arrow says so and goes down; at the end it goes.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const arrows = (page: Page): Locator => page.locator("[data-more-below] > span").locator("visible=true");

const edgesOf = (one: Locator): Promise<{ top: number; bottom: number }> =>
  one.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });

test("lineamientos «Scroll»: en la compu, los parámetros de Administración, hasta el final", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  const card = page.locator("[data-more-below] > span").locator("visible=true").first();
  await expect(card).toBeVisible();
  const before = await arrows(page).count();
  for (let taps = 0; taps < 20 && (await arrows(page).count()) === before; taps += 1) {
    await card.click();
    await page.waitForTimeout(400);
  }
  await expect(arrows(page)).toHaveCount(before - 1);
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
    for (let taps = 0; taps < 20 && (await arrows(page).count()); taps += 1) {
      await arrows(page).click();
      await page.waitForTimeout(400);
    }
    await expect(arrows(page)).toHaveCount(0);
  });
});
