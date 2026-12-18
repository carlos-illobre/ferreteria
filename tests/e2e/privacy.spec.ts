// RF-US-13: Privacidad is public: it opens without a session (no trip to Ingreso), the server answers it like any
// screen, it gives the contact of the server's CONTACT_EMAIL, and Ingreso links to it.
import { expect, test } from "@playwright/test";

test("RF-US-13: /privacidad se abre sin sesión, con el contacto del servidor", async ({ page }) => {
  const response = await page.goto("/privacidad");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Privacidad", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "consultas@ejemplo.com" })).toHaveAttribute(
    "href",
    "mailto:consultas@ejemplo.com",
  );
  // Nothing sends it to Ingreso once the session is found missing.
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/privacidad$/);
  await page.getByRole("link", { name: "Volver al ingreso" }).click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  // Ingreso is the site's address.
  expect(new URL(page.url()).pathname).toBe("/");
});

test("RF-US-13: el enlace «Privacidad» del ingreso lleva a la página", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacidad" }).click();
  await expect(page).toHaveURL(/\/privacidad$/);
  await expect(page.getByText("Última actualización:")).toBeVisible();
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-US-13: «Privacidad» está al final de «Conocer más»", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Conocer más" }).click();
    await page.getByRole("link", { name: "Privacidad" }).click();
    await expect(page).toHaveURL(/\/privacidad$/);
  });
});
