// RF-US-22 RF-US-23 (ADR-0047 §5): what someone without a permission sees, on the real backend: an account without
// roles gets «Todavía no tenés permisos.» instead of Vender and only what anyone may do in the menu; a screen they
// may not open says so; and «Mostrador» (selling and the products) sees only its screens and none of the products'
// changes; and someone whose role is taken away while a screen is open sees, right then, that they may not.
import { expect, test, type Page, type Response } from "@playwright/test";
import {
  e2eBarePhoneToken,
  e2eNoRolesEmail,
  e2eNoRolesToken,
  e2eProcessesEditToken,
  e2eProcessesViewToken,
} from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const menu = (page: Page): ReturnType<Page["getByRole"]> => page.getByRole("navigation", { name: "Menú" });

test("RF-US-23: una cuenta sin roles entra y ve que todavía no tiene permisos, con el menú de lo que puede cualquiera", async ({
  page,
}) => {
  await signedIn(page, "/sell", e2eNoRolesToken);
  await expect(page.getByText("Todavía no tenés permisos.")).toBeVisible();
  await expect(page.getByText("Te puede dar un rol: Usuario de prueba 1.")).toBeVisible();
  await expect(menu(page).getByRole("button", { name: "Vender" })).toHaveCount(0);
  await menu(page).getByRole("button", { name: "Más" }).click();
  for (const name of ["Clientes", "Costos", "RRHH", "Reportes", "Procesos", "Administración"]) {
    await expect(menu(page).getByRole("button", { name })).toHaveCount(0);
  }
  // RF-EM-07: their own reports.
  await menu(page).getByRole("button", { name: "Sugerencias" }).click();
  await expect(page.getByText("Todavía no hay reportes")).toBeVisible();
  await menu(page).getByRole("button", { name: "Configuración" }).click();
  await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
});

test("RF-US-22: una pantalla que no puede abrir, desde una dirección guardada, dice que no tiene permiso", async ({
  page,
}) => {
  await signedIn(page, "/reports", e2eNoRolesToken);
  await expect(page.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  await expect(
    page.getByText(/^Para ver Reportes hace falta .*Contador, Encargado, Gerente.* Todo el negocio/),
  ).toBeVisible();
  await expect(page.getByText("Te lo puede dar: Usuario de prueba 1.")).toBeVisible();
  await expect(page.getByText("No se pudo cargar")).toHaveCount(0);
});

test("RF-US-22: «Mostrador» ve Vender y Productos, sin cambiar productos ni sumarlos a un pedido", async ({
  browser,
}) => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/catalog", e2eBarePhoneToken);
  await expect(menu(phone).getByRole("button")).toHaveText(["Listas", "Vender", "Más"]);
  await phone
    .getByText(/^Cable unipolar/)
    .first()
    .click();
  await expect(phone.getByRole("button", { name: "Agregar a la venta" })).toBeVisible();
  await expect(phone.getByRole("button", { name: /^Sumar al pedido/ })).toHaveCount(0);
  await expect(
    phone.getByRole("button", { name: /^(Ver el código|Ponerle el código de barras)$/ }),
  ).toHaveCount(0);
  await expect(phone.getByRole("radiogroup", { name: "Porcentaje" })).toHaveCount(0);
  // A context of its own outlives the test: open, it would go on reacting to the next tests' changes.
  await phone.context().close();
});

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

// The first invented user gives or takes «Mostrador» from the account without roles, in Administración.
const switchCounter = async (page: Page, path: string): Promise<void> => {
  await page.goto("/users");
  const key = page.getByRole("button", { name: "Cambiar los roles" });
  const row = page.locator("div").filter({ hasText: e2eNoRolesEmail }).filter({ has: key }).last();
  await row.getByRole("button", { name: "Cambiar los roles" }).click();
  await page.getByRole("checkbox", { name: /^\s*Mostrador/ }).click();
  const isSaved = answered(page, path);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await isSaved;
};

// Last in the file: the account ends without roles again, as the tests above need it.
test("RF-US-24: a quien le quitan un rol con la pantalla abierta, la pantalla le dice enseguida que no tiene permiso", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/users");
  await switchCounter(page, "/api/admin/giveRole");
  // Without the config's options a context of its own lets the service worker in, which downloads the whole build
  // while the screen loads.
  const other = await (
    await browser.newContext({ baseURL: String(test.info().project.use.baseURL), serviceWorkers: "block" })
  ).newPage();
  await signedIn(other, "/catalog", e2eNoRolesToken);
  // A new device downloads the whole catalog first («Preparando los productos…»): like a page load, a busy machine
  // stretches it past expect's 5 s, so the products are awaited within the test's own time.
  await other.getByText("Cable unipolar").first().waitFor();
  await switchCounter(page, "/api/admin/takeRole");
  await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  await expect(menu(other).getByRole("button", { name: "Listas de precios" })).toHaveCount(0);
  await other.context().close();
});

// RF-PN-12: Procesos, with each of its permissions missing: what is not allowed is not drawn, and the server refuses
// it too (403), whatever the screen sends.
test.describe("Procesos sin cada permiso", () => {
  const statusOf = async (page: Page, path: string, body: unknown): Promise<number> =>
    (
      await page.request.post(path, { data: body, headers: { "Idempotency-Key": crypto.randomUUID() } })
    ).status();

  test("RF-PN-12: sin «Ver procesos», Procesos no está en el menú y no se abre", async ({ page }) => {
    await signedIn(page, "/processes", e2eNoRolesToken);
    await expect(page.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
    expect((await page.request.get("/api/processes/list")).status()).toBe(403);
  });

  test("RF-PN-12: con «Ver procesos» solo, mira y baja, sin crear, editar, cambiar el nombre, volver ni borrar", async ({
    page,
  }) => {
    await signedIn(page, "/processes", e2eProcessesViewToken);
    await page.getByRole("button", { name: /^Recepción de mercadería/ }).click();
    await page.locator(".bpmnShape").first().waitFor();
    await expect(page.getByRole("button", { name: "Bajar" })).toBeVisible();
    for (const name of ["Nuevo diagrama", "Editar", "Actualizar los datos", "Borrar"])
      await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Versiones" }).click();
    await expect(page.getByRole("button", { name: "Volver a esta versión" })).toHaveCount(0);
    expect(await statusOf(page, "/api/processes/create", { name: "Otro", description: "" })).toBe(403);
  });

  test("RF-PN-12: con «Cambiar procesos» y sin «Borrar procesos», edita pero no borra", async ({ page }) => {
    await signedIn(page, "/processes", e2eProcessesEditToken);
    await page.getByRole("button", { name: /^Recepción de mercadería/ }).click();
    await expect(page.getByRole("button", { name: "Editar" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Borrar", exact: true })).toHaveCount(0);
    const { diagrams } = (await (await page.request.get("/api/processes/list")).json()) as {
      diagrams: { id: string; version: number }[];
    };
    const [first] = diagrams;
    expect(await statusOf(page, "/api/processes/delete", { id: first?.id, version: first?.version })).toBe(
      403,
    );
  });
});
