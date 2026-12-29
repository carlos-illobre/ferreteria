// CU-25 RF-SC-15 RF-SC-16 Anomalías: what was sold without internet: one a person decides, and one whose total nothing explains.
import { test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { shot } from "./shot";

for (const mode of ["light", "dark"] as const) {
  test(`sold without internet, ${mode}`, async ({ page }) => {
    test.skip(isPhone());
    const title = "Venta sin internet para revisar";
    await open(page, "/anomalies?anomalies=offline", { mode, ready: title });
    await page.getByText(title).first().click();
    await shot(page, "anomalies-offline-review");
    await page.getByText("Venta sin internet con otro total").first().click();
    await shot(page, "anomalies-offline-total");
  });
}
