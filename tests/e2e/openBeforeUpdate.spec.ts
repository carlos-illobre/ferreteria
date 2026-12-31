// RF-GE-04 ADR-0041 §3: a page open from before a version that breaks the contract: its next request, whatever it is, shows
// «Hay una versión nueva», and the sale in progress comes back after «Actualizar».
import { expect, test, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { phoneOnSell } from "./phonePhotoSteps";
import { signedIn } from "./signedIn";

// From here on, its requests go as the page of two versions ago sends them.
const fromBefore = async (page: Page): Promise<void> => {
  await page.route("**/api/**", (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-api-version": String(apiVersion - 2) } }),
  );
};

const newVersion = (page: Page) => page.getByRole("button", { name: "Actualizar", exact: true });

test("RF-GE-04: el celular abierto desde antes lo dice en su próximo pedido", async ({ browser }) => {
  const phone = await phoneOnSell(browser);
  await phone.getByPlaceholder(/^Buscá un producto/).waitFor();
  await fromBefore(phone);
  await expect(newVersion(phone)).toBeHidden();
  await phone
    .getByRole("link", { name: "Caja" })
    .or(phone.getByRole("button", { name: "Caja" }))
    .click();
  await expect(phone.getByText("Hay una versión nueva.")).toBeVisible();
  await expect(newVersion(phone)).toBeVisible();
  await phone.context().close();
});

test("RF-GE-04: la venta que se estaba armando sigue después de «Actualizar»", async ({ page }) => {
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("cemento de contacto");
  await page.getByRole("option").first().click();
  const line = page.getByText("Cemento de contacto Fixnova 250 cc").first();
  await expect(line).toBeVisible();
  await fromBefore(page);
  await page.getByRole("button", { name: "Ventas del día y caja" }).click();
  await expect(newVersion(page)).toBeVisible();
  // The screen itself waits for the new version; the sale is kept.
  await page.getByRole("button", { name: "Vender", exact: true }).click();
  await page.unroute("**/api/**");
  await newVersion(page).click();
  await expect(line).toBeVisible();
  await expect(newVersion(page)).toBeHidden();
});
