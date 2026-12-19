// RF-US-14: the production build with the demo's address set at build time (as deploy.yml builds the image) shows
// «Probar la demo» next to «Privacidad» on Ingreso, and no demo band. Without the address the link is not there
// (publicDemo.test.ts).
import { expect, test } from "@playwright/test";
import { e2eDemoUrl } from "./e2eSession";

test("RF-US-14: «Probar la demo» está en el pie de la tarjeta del ingreso", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Probar la demo" })).toHaveAttribute("href", e2eDemoUrl);
  await expect(page.getByText("Demo con datos inventados")).toHaveCount(0);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-US-14: «Probar la demo» está al final de «Conocer más»", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Conocer más" }).click();
    await expect(page.getByRole("link", { name: "Probar la demo" })).toHaveAttribute("href", e2eDemoUrl);
  });
});
