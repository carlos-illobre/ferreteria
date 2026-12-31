// CU-03 RF-AN-04 RF-US-29 Anomalías (/anomalies) for smaller accounts: what the server sends each one.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { shot } from "./shot";

// RF-AN-04: what a smaller account sees, by its permissions (the mocks' «mock-roles» and «mock-permissions»).
const startWith = (page: Page, key: "mock-roles" | "mock-permissions", list: string[]): Promise<unknown> =>
  page.addInitScript(([name, value]) => sessionStorage.setItem(`/|${name}`, value), [
    key,
    JSON.stringify(list),
  ] as const);

for (const mode of ["light", "dark"] as const) {
  // Everything an Administrador sees, and the exclusive kinds, reviewed confirming who acts (RF-US-29).
  test(`only SuperAdministrador, ${mode}`, async ({ page }) => {
    await startWith(page, "mock-roles", ["superAdmin"]);
    await open(page, "/anomalies", { mode, ready: "Pedido que la pantalla no ofrece" });
    await shot(page, "anomalies-superadmin");
  });

  // «Anomalías del negocio» without «Resolver anomalías del negocio»: neither the comment nor «Marcar revisada».
  test(`only seeing, ${mode}`, async ({ page }) => {
    await startWith(page, "mock-permissions", ["anomalies.view"]);
    const row = page.getByText("La factura de ERPA trae otro precio").first();
    await open(page, "/anomalies", { mode, ready: "La factura de ERPA trae otro precio" });
    if (isPhone()) await row.click();
    await page.getByText(/^Podés verla\./).waitFor();
    await shot(page, "anomalies-only-seeing");
  });
}

test("only SuperAdministrador, nothing yet", async ({ page }) => {
  await startWith(page, "mock-roles", ["superAdmin"]);
  await open(page, "/anomalies?anomalies=none", { ready: "Todo en orden" });
  await shot(page, "anomalies-superadmin-none");
});
