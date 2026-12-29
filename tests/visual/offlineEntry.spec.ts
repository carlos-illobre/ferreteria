// CU-25 RF-SC-02 RF-SC-32 RF-SC-34 (ADR-0060 §10): Ingreso during a cut and with something waiting, the first moment after it, and
// Configuración. Against the build that has it (VITE_OFFLINE).
import { test, type Locator, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { offlineServer } from "./offlineServer";
import { offlineSteps } from "./offlineSteps";
import { open } from "./open";
import { offlinePort } from "./publicDemoPort";
import { shot } from "./shot";

test.use({ baseURL: `http://localhost:${offlinePort}` });

const { openSell, withOneKept } = offlineSteps;

// The computer's countdown moves every second.
const countdown = (page: Page): Locator[] => {
  const row = page.getByText(/^El código cambia en/).locator("..");
  return [row.locator("svg"), row.locator("b")];
};
const phoneIsIn = (page: Page): Promise<void> =>
  page.frameLocator("iframe").getByText("Lo que lleva").first().waitFor();

test("RF-SC-34: Ingreso, with something waiting", async ({ page }) => {
  const server = await withOneKept(page);
  server.answers = [null];
  await server.cut(false);
  await page.goto("/");
  await page.getByText("Hay ventas sin mandar en esta compu.").waitFor();
  await phoneIsIn(page);
  await shot(page, "offline-login", { mask: countdown(page) });
});

test("RF-SC-32: Ingreso in a cut, and then «Listo»", async ({ page }) => {
  const server = await openSell(page);
  await page.goto("/");
  await phoneIsIn(page);
  // In mocks mode somebody is always in, also here: what the page does for them ends first.
  await page.waitForLoadState("networkidle");
  await server.cut(true);
  await page.getByText("Para entrar, compartí los datos del celular con esta compu.").waitFor();
  await shot(page, "offline-login-cut", { mask: countdown(page) });
  await server.cut(false);
  await page.goto("/sell");
  await page.getByText("Listo: podés seguir sin internet.").waitFor();
  await shot(page, "offline-ready");
});

for (const mode of ["light", "dark"] as const)
  test(`RF-SC-02: Configuración, ${mode}`, async ({ page }) => {
    await offlineServer(page);
    await open(page, "/settings", { mode, ready: "Seguir vendiendo sin internet" });
    await page.getByText(isPhone() ? "Por ahora, solo en la compu." : /^Lista en esta compu/).waitFor();
    if (isPhone()) await page.getByText("Seguir vendiendo sin internet").scrollIntoViewIfNeeded();
    await shot(page, "offline-settings");
  });
