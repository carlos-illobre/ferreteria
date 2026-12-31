// RF-CF-16 RF-US-21 ADR-0049 §3.4, docs/ux/lineamientos.md «Scroll»: with many notices and a low window, the arrow says there
// is more below, the last thing is reached and what the screen is for stays in sight. The notices are invented, put in the
// server's answer.
import { expect, test, type Page } from "@playwright/test";
import { goDown } from "./moreBelowSteps";
import { signedIn } from "./signedIn";

const withNotices = async (page: Page, url: string, place: "secrets" | "users"): Promise<void> => {
  const notices = Array.from({ length: 9 }, (_, at) => ({
    id: `invented-${at}`,
    place,
    text: `Usuario de prueba 1 hizo el cambio inventado número ${at + 1}.`,
    when: "Hoy, 12:00",
  }));
  await page.route(url, async (route) => {
    const response = await route.fetch();
    const data = (await response.json()) as object;
    await route.fulfill({ response, json: { ...data, notices } });
  });
};

const numbered = (page: Page, at: number): ReturnType<Page["getByText"]> =>
  page.getByText(`cambio inventado número ${at}.`);

test.describe("en una compu con la ventana baja", () => {
  test.use({ viewport: { width: 1100, height: 560 } });

  test("RF-CF-16 lineamientos «Scroll»: Claves de servicios, las claves y los avisos hasta el final", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 440 });
    await withNotices(page, "**/api/secrets/secrets", "secrets");
    await signedIn(page, "/secrets");
    await expect(page.getByRole("heading", { name: "Cambios de los últimos 7 días" })).toBeInViewport();
    await expect(page.getByText("Pedidos de lectores", { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(numbered(page, 9)).not.toBeInViewport();
    await goDown(page.locator("div:has(> h2):not(:has(button)) + [data-more-below]"));
    await expect(numbered(page, 9)).toBeInViewport({ ratio: 1 });
    const keys = page.locator(
      'div:has(:text-is("Pedidos de lectores")):not(:has(h1)):has(+ [data-more-below])',
    );
    // Whatever the last of its cards ends with.
    const last = keys.locator("button, p, span").last();
    await expect(last).not.toBeInViewport();
    await goDown(page.locator('div:has(:text-is("Pedidos de lectores")):not(:has(h1)) + [data-more-below]'));
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test("RF-US-21 lineamientos «Scroll»: Usuarios, los avisos hasta el final y la lista a la vista", async ({
    page,
  }) => {
    await withNotices(page, "**/api/admin/admin", "users");
    await signedIn(page, "/users");
    await expect(numbered(page, 1)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Agregar" })).toBeInViewport({ ratio: 1 });
    await expect(page.locator("[data-screen]").getByText("usuario1@ejemplo.com").first()).toBeInViewport({
      ratio: 1,
    });
    await expect(numbered(page, 9)).not.toBeInViewport();
    const hint = page.locator("div:not(:has(button)) + [data-more-below]").filter({ visible: true });
    await expect(hint).toHaveCount(1);
    await numbered(page, 1).hover();
    await page.mouse.wheel(0, 2000);
    await expect(numbered(page, 9)).toBeInViewport({ ratio: 1 });
    await expect(hint).toHaveCount(0);
  });
});

test("RF-CF-16: sin avisos, Claves de servicios no tiene columna derecha, y su «?» dice cómo se cuidan", async ({
  page,
}) => {
  await page.route("**/api/secrets/secrets", async (route) => {
    const response = await route.fetch();
    const data = (await response.json()) as object;
    await route.fulfill({ response, json: { ...data, notices: [] } });
  });
  await signedIn(page, "/secrets");
  await expect(page.getByText("Pedidos de lectores", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Cambios de los últimos/ })).toHaveCount(0);
  await expect(page.getByText("Todos se enteran")).toHaveCount(0);
  await page.getByRole("button", { name: "Ayuda" }).click();
  await expect(page.getByText("Todos se enteran")).toBeInViewport({ ratio: 1 });
});
