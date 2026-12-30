// RF-CF-21 CU-23: the approved look of the band of preproduction, on top of a framed screen and of Ingreso (the mock
// backend says the environment from ?ambiente=preproduccion, as the server says it with the account).
import { expect, test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { loginCountdown } from "./loginCountdown";
import { open } from "./open";
import { shot } from "./shot";

for (const mode of ["light", "dark"] as const) {
  test(`a framed screen, ${mode}`, async ({ page }) => {
    await open(page, "/sell?ambiente=preproduccion", { mode, ready: "Preproducción" });
    await shot(page, "preproduction-sell");
  });
}

test("Ingreso, signed in", async ({ page }) => {
  await open(page, "/?ambiente=preproduccion", { ready: "Preproducción" });
  await shot(page, "preproduction-login", { mask: isPhone() ? [] : loginCountdown(page) });
});

// S7 SRV-1: a server that does not know its environment has its own band.
test("the installation is not known", async ({ page }) => {
  await open(page, "/sell?ambiente=desconocido", { ready: "Atención:" });
  await shot(page, "preproduction-unknown");
});

// S7 UI-2: a phone's page starts under the band (on the computer, the product opens as its own screen).
test("a product's page on the phone", async ({ page }) => {
  test.skip(!isPhone(), "a page only on the phone");
  await open(page, "/catalog?ambiente=preproduccion", { ready: "Preproducción" });
  await page
    .getByText(/serie 700 cr-v/i)
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeInViewport();
  await shot(page, "preproduction-product-page");
});
