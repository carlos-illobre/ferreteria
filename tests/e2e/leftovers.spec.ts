// RNF-29 (ADR-0043 §9): what the browser keeps. «Salir» takes the sale in progress and the catalog's copy with
// it, and the next sign-in downloads the catalog again; the API's answers never go to the browser's cache; a link
// with a «?p=» that is not one of the app's own paths opens Ingreso, never a blank page.
import { expect, test, type Page } from "@playwright/test";
import { e2eConfirmedToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const finder = (page: Page) => page.getByPlaceholder("Buscá un producto para sumarlo");

const catalogDbs = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => String(name)));

const keptKeys = (page: Page): Promise<string[]> => page.evaluate(() => Object.keys(sessionStorage));

test("RNF-29: «Salir» borra la venta en curso y el catálogo del navegador; al volver, el catálogo baja otra vez", async ({
  page,
}) => {
  // The session stays on the server: the other tests sign in with it.
  await page.route("**/api/login/signOut", (route) => route.fulfill({ json: {} }));
  await signedIn(page, "/sell");
  await finder(page).fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await expect.poll(() => keptKeys(page)).toContain("/|ferrebress-sale");
  expect(await catalogDbs(page)).toContain("ferrebress-catalog");

  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  expect(await keptKeys(page)).not.toContain("/|ferrebress-sale");
  await expect.poll(() => catalogDbs(page)).not.toContain("ferrebress-catalog");

  // Back in with another session, as signing in again gives: the one that was left lets nobody in (S11 NEW-4).
  const full = page.waitForResponse("**/api/catalog/full");
  await signedIn(page, "/sell", e2eConfirmedToken);
  expect((await full).ok()).toBe(true);
  await expect(page.getByRole("button", { name: "Cable unipolar 2,5 mm² celeste", exact: true })).toHaveCount(
    0,
  );
  await finder(page).fill("cable");
  await expect(page.getByRole("option", { name: /Cable unipolar/ })).toBeVisible();
});

test("RNF-29: las respuestas de la API no quedan en la caché del navegador", async ({ page }) => {
  const account = page.waitForResponse("**/api/login/account");
  await signedIn(page, "/sell");
  expect((await account).headers()["cache-control"]).toContain("private, no-store");
});

test.describe("RNF-29: un enlace con «?p=» ajeno abre el ingreso", () => {
  for (const path of ["//ejemplo.com/x", "/\\ejemplo.com", "\t//ejemplo.com"])
    test(`?p=${encodeURIComponent(path)}`, async ({ page }) => {
      const errors: Error[] = [];
      page.on("pageerror", (error) => errors.push(error));
      await page.goto(`/?p=${encodeURIComponent(path)}`);
      await expect(page.getByText("Entrá con tu celular")).toBeVisible();
      expect([new URL(page.url()).pathname, errors]).toEqual(["/", []]);
    });

  test("ADR-0011: una dirección propia se abre", async ({ page }) => {
    await page.goto(`/?p=${encodeURIComponent("/privacidad")}`);
    await expect(page).toHaveURL(/\/privacidad$/);
  });
});
