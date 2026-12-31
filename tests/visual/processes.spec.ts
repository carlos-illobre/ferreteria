// CU-22 Procesos (/processes, P-24): the list, the viewer and the editor on the computer and the phone, its layers and
// each state of the screen (RF-PN-01 to RF-PN-13, RF-PN-16).
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { bring, change, drawn, edit, fixture, openDiagram, save, tooMany } from "./processesSteps";
import { shot } from "./shot";

const openProcesses = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/processes", { mode, ready: "Venta en el mostrador" });

for (const mode of ["light", "dark"] as const) {
  // RF-PN-01: the list; on the computer, the first diagram open beside it.
  test(`default, ${mode}`, async ({ page }) => {
    await openProcesses(page, mode);
    if (!isPhone()) await drawn(page);
    await shot(page, "processes-default");
  });

  // RF-PN-01 RF-PN-16: the viewer, the drawing fitted.
  test(`viewer, ${mode}`, async ({ page }) => {
    await openProcesses(page, mode);
    await openDiagram(page, "Recepción de mercadería");
    await shot(page, "processes-viewer");
  });

  // RF-PN-05 RF-PN-16: the editor with what surrounds it, an element chosen with its buttons beside it.
  test(`editor, ${mode}`, async ({ page }) => {
    await openProcesses(page, mode);
    await edit(page, "Venta en el mostrador");
    // The phone opens at a readable size from the start (RF-PN-16): its first task is in sight.
    await page.locator(isPhone() ? '[data-id="Task_find"]' : '[data-id="Task_charge"]').click();
    await shot(page, "processes-editor");
  });
}

test.describe("states", () => {
  test.beforeEach(({ page }) => openProcesses(page));

  // RF-PN-03 RF-PN-05: «Agregar»: on the computer the chosen one waits for a press; on the phone, the sheet.
  test("add", async ({ page }) => {
    await edit(page, "Venta en el mostrador");
    if (isPhone()) await page.getByRole("button", { name: "Agregar", exact: true }).click();
    else
      await page
        .getByRole("navigation", { name: "Agregar" })
        .getByRole("button", { name: /^Compuerta exclusiva/ })
        .click();
    await shot(page, "processes-add");
  });

  // RF-PN-01: a name already used.
  test("name repeated", async ({ page }) => {
    await page.getByRole("button", { name: "Nuevo diagrama" }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("Cierre de caja");
    await page.getByRole("button", { name: "Crear el diagrama" }).click();
    await page.getByText("Ya hay un diagrama con ese nombre.").waitFor();
    await shot(page, "processes-name-repeated");
  });

  // RF-PN-06: leaving with unsaved changes.
  test("leave without saving", async ({ page }) => {
    await edit(page, "Recepción de mercadería");
    await change(page);
    await page.getByRole("button", { name: "Listo" }).click();
    await shot(page, "processes-leave");
  });

  // RF-PN-08: someone else saved it first: nothing is merged.
  test("saved by someone else", async ({ page }) => {
    await edit(page, "Venta en el mostrador");
    await change(page);
    await save(page);
    await page.getByText("Otra persona guardó este diagrama mientras lo cambiabas.").waitFor();
    await shot(page, "processes-conflict");
  });

  // RF-PN-08: whoever looks hears it at once.
  test("heard saved", async ({ page }) => {
    await openDiagram(page, "Pedido a un proveedor");
    await page.getByText("Usuario de prueba B guardó cambios en este diagrama.").waitFor();
    await shot(page, "processes-heard-saved");
  });

  test("heard deleted", async ({ page }) => {
    await openDiagram(page, "Devolución de un producto");
    await page.getByText("Usuario de prueba C borró este diagrama.").waitFor();
    await shot(page, "processes-heard-deleted");
  });

  // RF-PN-11: a file with what the editor does not draw, with the list.
  test("file refused", async ({ page }) => {
    await edit(page, "Recepción de mercadería");
    await bring(page, fixture("bad/timer-and-subprocess.bpmn"));
    await page.getByText("No se pudo traer el archivo").waitFor();
    await shot(page, "processes-file-refused");
  });

  // RF-PN-11: tasks of another kind brought as tasks.
  test("tasks converted", async ({ page }) => {
    await edit(page, "Recepción de mercadería");
    await bring(page, fixture("good/camunda-export.bpmn"));
    await page.getByText("Se trajo el diagrama del archivo.").waitFor();
    await shot(page, "processes-tasks-converted");
  });

  // RF-PN-13: past the limit, and the room full.
  test("too many elements", async ({ page }) => {
    await edit(page, "Recepción de mercadería");
    await bring(page, tooMany());
    await page.getByText(/demasiado grande/).waitFor();
    await shot(page, "processes-too-many");
  });

  test("room full", async ({ page }) => {
    await edit(page, "Inventario de fin de año");
    await change(page);
    await save(page);
    await page.getByText("Se llenó el lugar de los diagramas.", { exact: false }).waitFor();
    await shot(page, "processes-room-full");
  });

  // RF-PN-07: the versions, and none yet.
  test("versions", async ({ page }) => {
    await openDiagram(page, "Venta en el mostrador");
    await page.getByRole("button", { name: "Versiones" }).click();
    await page.getByText("Versión 3").first().waitFor();
    if (isPhone()) await page.getByRole("button", { name: /^Versión 3/ }).click();
    // On the phone the diagram itself is a dialog too: wait for the drawing of «Versiones anteriores».
    const versions = page.getByRole("dialog", { name: "Versiones anteriores" });
    await versions.locator(".bpmnShape").first().waitFor();
    await versions.getByText("Versión 3 · Ayer, 17:25").waitFor();
    await shot(page, "processes-versions");
  });

  test("no versions", async ({ page }) => {
    await openDiagram(page, "Cierre de caja");
    await page.getByRole("button", { name: "Versiones" }).click();
    await page.getByText("Este diagrama todavía no tiene versiones anteriores.").waitFor();
    await shot(page, "processes-no-versions");
  });

  // CU-22: «Nuevo diagrama»: its name and description.
  test("new diagram", async ({ page }) => {
    await page.getByRole("button", { name: "Nuevo diagrama" }).first().click();
    await page.getByRole("textbox", { name: "Nombre" }).fill("Pedido por teléfono");
    await shot(page, "processes-new");
  });

  // RF-PN-01: «Actualizar los datos»: the drawing does not change.
  test("rename", async ({ page }) => {
    await openDiagram(page, "Recepción de mercadería");
    await page.getByRole("button", { name: "Actualizar los datos" }).click();
    await page.getByRole("textbox", { name: "Nombre" }).waitFor();
    await shot(page, "processes-rename");
  });

  // RF-PN-10: «Bajar»: the file and the two images; on the phone, «Archivo» in the editor also brings one in.
  test("download", async ({ page }) => {
    if (isPhone()) {
      await edit(page, "Recepción de mercadería");
      await page.getByRole("button", { name: "Archivo" }).click();
    } else {
      await openDiagram(page, "Recepción de mercadería");
      await page.getByRole("button", { name: "Bajar" }).click();
    }
    await page
      .getByRole("menuitem", { name: /archivo BPMN/i })
      .first()
      .waitFor();
    await shot(page, "processes-download");
  });

  // RF-GE-02: not saved: the drawing stays, with «Reintentar».
  test("not saved", async ({ page }) => {
    await edit(page, "Cierre de caja");
    await change(page);
    await save(page);
    await page.getByText(/^Guardar el diagrama\. No sabemos si se guardó/).waitFor();
    await shot(page, "processes-not-saved");
  });
});

// RF-PN-01: none yet: the invitation to draw the first.
test("empty", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("/|mock-processes", "empty"));
  await open(page, "/processes", { ready: "Todavía no hay diagramas" });
  await shot(page, "processes-empty");
});
