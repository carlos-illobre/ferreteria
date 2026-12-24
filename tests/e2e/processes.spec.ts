// CU-22 RF-PN-01 RF-PN-05 to RF-PN-09 (ADR-0051 §9): Procesos against the server, as someone uses it: create a
// diagram, draw it with «Agregar» and with the next one, add lanes, save, two pages at once, versions and deleting with
// «Deshacer». Files: processesFiles.spec.ts; the phone and the keyboard: processesTouchKeys.spec.ts.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";
import { create, element } from "./processesSteps";

test("CU-22 RF-PN-05 RF-PN-06: crear, dibujar con «Agregar» y con el siguiente, un carril, y guardar", async ({
  page,
}) => {
  await create(page, "Pedido por teléfono");
  const rail = page.getByRole("navigation", { name: "Agregar" });
  await rail.getByRole("button", { name: /^Tarea/ }).click();
  const box = await page.getByRole("group", { name: "Dibujo del diagrama" }).boundingBox();
  if (!box) throw new Error("no canvas");
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.8);
  await expect(element(page, /^Tarea/)).toHaveCount(1);
  await element(page, /^Evento de inicio/).click();
  await page.getByRole("button", { name: "Agregar una tarea después" }).click();
  await expect(element(page, /^Tarea/)).toHaveCount(2);
  await rail.getByRole("button", { name: /^Agregar carril/ }).click();
  await expect(element(page, /^Carril/)).toHaveCount(1);
  await expect(page.getByText("Sin guardar")).toBeVisible();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Listo: se guardó el diagrama.")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Pedido por teléfono/ }).click();
  await expect(element(page, /^Tarea/)).toHaveCount(2);
});

const edit = async (page: Page, name: string): Promise<void> => {
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await page.locator(".bpmnShape").first().waitFor();
  await page.getByRole("button", { name: "Editar" }).click();
};

const addLane = async (page: Page): Promise<void> => {
  await page
    .getByRole("navigation", { name: "Agregar" })
    .getByRole("button", { name: /^Agregar carril/ })
    .click();
  await expect(page.getByText("Sin guardar")).toBeVisible();
};

// The list the screen asks again: once after its own save, once more when it hears the server's processesChanged.
const listReads = (page: Page): { count: () => number } => {
  let count = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/processes/list")) count += 1;
  });
  return { count: () => count };
};

test("RF-PN-08: dos páginas cambian el mismo: la segunda se entera, y guarda la suya como copia", async ({
  page,
}) => {
  await signedIn(page, "/processes");
  const other = await page.context().newPage();
  await other.goto("/processes");
  await edit(page, "Venta en el mostrador");
  await edit(other, "Venta en el mostrador");
  await addLane(page);
  await addLane(other);
  const reads = listReads(page);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Listo: se guardó el diagrama.")).toBeVisible();
  // Its own save, heard back from the server, is not said as someone else's.
  await expect.poll(reads.count).toBeGreaterThanOrEqual(2);
  await expect(page.getByText(/guardó cambios en este diagrama/)).toHaveCount(0);
  await expect(other.getByText("Usuario de prueba 1 guardó cambios en este diagrama.")).toBeVisible();
  await other.getByRole("button", { name: "Guardar", exact: true }).click();
  await other.getByRole("button", { name: "Guardar el mío como copia" }).click();
  await expect(other.getByText("Listo: se guardó como «Venta en el mostrador (copia)».")).toBeVisible();
  await other.close();
});

test("RF-PN-07 RF-PN-09: volver a una versión, y borrar con «Deshacer»", async ({ page }) => {
  await create(page, "Cierre del día");
  await addLane(page);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Guardado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();
  await page.getByRole("button", { name: "Versiones" }).click();
  await page.getByRole("button", { name: "Volver a esta versión" }).click();
  await expect(page.getByText(/^Listo: el diagrama volvió a la versión/)).toBeVisible();
  await expect(element(page, /^Carril/)).toHaveCount(0);
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page.getByRole("button", { name: /^Cierre del día/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByRole("button", { name: /^Cierre del día/ })).toBeVisible();
  await page.getByRole("button", { name: "Borrar" }).click();
  const deleted = page.waitForResponse(
    (response) => response.url().endsWith("/api/processes/delete") && response.ok(),
  );
  await page.clock.runFor(5000);
  await deleted;
  await page.reload();
  await expect(page.getByRole("button", { name: /^Venta en el mostrador/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^Cierre del día/ })).toHaveCount(0);
});
