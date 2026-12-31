// RF-CF-07, RF-LP-18, ADR-0048 §4: a sheet in force whose file is missing (the invented data stores none, as a
// database restored on a new machine) stays in Planillas with its products, without «Descargar» and
// with its name as plain text (RF-VP-06), on the computer and on the phone.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const withoutItsFile = async (page: Page): Promise<void> => {
  await signedIn(page, "/lists");
  await expect(page.getByText("IXNOVA", { exact: true }).first()).toBeVisible();
  // A cell of its own on the computer; after the day on the phone.
  await expect(page.getByText(/^4$|· 4 productos/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Descargar IXNOVA lista 48.xlsx" })).toHaveCount(0);
  await expect(page.locator('[data-tip="Ver la planilla"]').filter({ hasText: "IXNOVA" })).toHaveCount(0);
};

test("RF-CF-07: la planilla vigente sin su archivo sigue en Planillas, sin «Descargar»", async ({ page }) => {
  await withoutItsFile(page);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-CF-07: la planilla vigente sin su archivo sigue en Planillas, sin «Descargar»", async ({
    page,
  }) => {
    await withoutItsFile(page);
  });
});
