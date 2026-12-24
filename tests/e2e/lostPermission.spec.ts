// RF-US-24 RF-GE-05 (S5 UI-1): a person loses the permission of the screen they work on while a save of theirs failed
// and waits for «Reintentar». It goes with the screen: it is never sent again (the server would refuse it and take it
// for a request the screen never offers), and the person is told «No se hizo el cambio». The ninth invented account
// draws processes; the first one takes «Ver procesos» and «Cambiar procesos» from its role, and gives them back.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2eProcessesEditToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const ROLE = /^Dibuja procesos/;

// The first invented user, in Roles, takes the two permissions of Procesos from the ninth one's role, or gives them
// back («Cambiar procesos» needs «Ver procesos»: off in that order, on in the other).
const switchProcesses = async (browser: Browser, isOn: boolean): Promise<void> => {
  const admin = await (await browser.newContext()).newPage();
  await signedIn(admin, "/roles");
  await admin.getByRole("button", { name: ROLE }).click();
  const order = [/^\s*Cambiar procesos/, /^\s*Ver procesos/];
  for (const name of isOn ? order.reverse() : order) await admin.getByRole("checkbox", { name }).click();
  const saved = admin.waitForResponse((r) => r.url().endsWith("/api/roles/save") && r.ok());
  await admin.getByRole("button", { name: "Guardar cambios" }).click();
  await saved;
  await admin.context().close();
};

const failedSave = async (page: Page): Promise<string[]> => {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/processes/save?")) sent.push(request.url());
  });
  await signedIn(page, "/processes", e2eProcessesEditToken);
  await page.getByRole("button", { name: "Nuevo diagrama" }).click();
  await page.getByRole("textbox", { name: "Nombre" }).fill("Antes de perder el permiso");
  await page.getByRole("button", { name: "Crear el diagrama" }).click();
  await page
    .getByRole("navigation", { name: "Agregar" })
    .getByRole("button", { name: /^Agregar carril/ })
    .click();
  // The server fails once (a 500), so the save waits for «Reintentar».
  await page.route("**/api/processes/save?*", (route) =>
    route.fulfill({ status: 500, json: { code: "internal", message: "Something failed." } }),
  );
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("No se pudo guardar el diagrama.")).toBeVisible();
  await page.unroute("**/api/processes/save?*");
  return sent;
};

test("S5 UI-1 RF-US-24: sin el permiso de la pantalla, lo que falló ahí no se vuelve a mandar y dice «No se hizo el cambio»", async ({
  page,
  browser,
}) => {
  const sent = await failedSave(page);
  await switchProcesses(browser, false);
  await expect(page.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  await expect(page.getByText("No se hizo el cambio")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  expect(sent).toHaveLength(1);
  // The role as it was, for the walks of Procesos.
  await switchProcesses(browser, true);
  await expect(page.getByRole("button", { name: "Nuevo diagrama" })).toBeVisible();
});
