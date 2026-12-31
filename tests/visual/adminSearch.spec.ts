// CU-02 Parámetros (/admin): what its search leaves, what it says is somewhere else and when there is nothing.
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

for (const [name, query] of [
  ["found", "recargo"],
  ["elsewhere", "horario"],
  ["none", "zapato"],
] as const)
  test(name, async ({ page }) => {
    await open(page, "/admin", { ready: "Datos públicos" });
    await page.getByPlaceholder("recargo, redondeo").fill(query);
    await shot(page, `admin-search-${name}`);
  });
