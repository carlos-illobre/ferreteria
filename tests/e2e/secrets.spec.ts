// P-23 RF-CF-16 RF-US-29 ADR-0049 §3 (plan T3): the secrets screen against the real backend, GitHub invented
// (server.mjs): on the computer, loading a key asks to confirm who acts before the key leaves the screen, so it never
// waits on the device; then a key GitHub does not take, a classic one, one without the issues, one kept, replaced and deleted, each
// telling everyone with the permission on top. On the phone, kept and deleted. No errors and no sideways scroll.
import { expect, test, type Page } from "@playwright/test";
import { e2eConfirmedPhoneToken, e2eConfirmedToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const KEY = "github_pat_inventado1234";

const opened = async (page: Page, token?: string): Promise<string[]> => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await signedIn(page, "/secrets", token);
  await expect(page.getByText("Pedidos de lectores", { exact: true })).toBeVisible();
  return errors;
};

const tryKey = async (page: Page, value: string): Promise<void> => {
  const field = page.getByLabel("La clave", { exact: true });
  await field.fill(value);
  await expect(field).toHaveValue(value);
  await page.getByRole("button", { name: "Probar y guardar" }).click();
};

// The load window opens once the person confirmed who acts (already, on these sessions).
const loadKey = async (page: Page, button: "Cargar" | "Reemplazar", value: string): Promise<void> => {
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: button, exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await tryKey(page, value);
  // The toast of a load just before may still be on: the last one is this load's.
  await expect(page.getByText("Clave de GitHub cargada.").last()).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
};

const deleteKey = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Borrar", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Borrar", exact: true }).click();
  await expect(page.getByText("Clave de GitHub borrada.")).toBeVisible();
  await expect(page.getByText("Sin cargar", { exact: true })).toBeVisible();
};

const isFlat = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const deviceHolds = (page: Page, value: string): Promise<boolean> =>
  page.evaluate(
    (key) =>
      JSON.stringify({ ...localStorage }).includes(key) ||
      JSON.stringify({ ...sessionStorage }).includes(key),
    value,
  );

test("RF-US-29 ADR-0049 §3.1: en la compu, «Cargar» pide confirmar antes de escribir la clave; cancelado, no se abre", async ({
  page,
}) => {
  const errors = await opened(page);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
  await expect(
    gate.getByText(/Entrá otra vez con tu cuenta de Google: volvés a esta pantalla para seguir\./),
  ).toBeVisible();
  await expect(page.getByLabel("La clave", { exact: true })).toHaveCount(0);
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("No se hizo el cambio")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("RF-US-29: de vuelta de Google ya confirmado, la ventana de carga se abre sola y nada dice que se guardó", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // What the tab kept before going to Google: only the preparation, which carries nothing, and which key.
  await page.addInitScript(() => {
    if (sessionStorage.getItem("/|secretsLoading")) return;
    const preparation = {
      path: "/api/secrets/prepare",
      body: "{}",
      key: "k",
      actedAt: new Date().toISOString(),
    };
    sessionStorage.setItem("/|powerAction", JSON.stringify([{ ...preparation, isPreparation: true }]));
    sessionStorage.setItem("/|secretsLoading", "githubIssuesToken");
  });
  await signedIn(page, "/secrets?google=confirmed", e2eConfirmedToken);
  await expect(page.getByLabel("La clave", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Ya confirmaste que sos vos. La clave no queda guardada en este dispositivo."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar el cambio" })).toHaveCount(0);
  await expect(page.getByText(/se guardó/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("RF-CF-16 ADR-0049 §3.4 §3.5: en la compu, la prueba rechaza, guarda, reemplaza y borra, y todos se enteran", async ({
  page,
}) => {
  const errors = await opened(page, e2eConfirmedToken);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await tryKey(page, "github_pat_vencida1");
  await expect(
    page.getByText("GitHub no aceptó esta clave: está vencida o mal copiada. No se guardó."),
  ).toBeVisible();
  // ADR-0025 §4 (S3 SRV-2): a classic token is never kept.
  await tryKey(page, "ghp_clasica1234");
  await expect(page.getByText(/Esta clave de GitHub es de las clásicas/)).toBeVisible();
  await tryKey(page, "github_pat_sin-permiso1");
  await expect(page.getByText(/no puede anotar pedidos en el proyecto de GitHub/)).toBeVisible();
  await tryKey(page, KEY);
  await expect(page.getByText("Clave de GitHub cargada.")).toBeVisible();
  await expect(page.getByText("Cargada el 16/12/2026")).toBeVisible();
  await expect(
    page.getByText("Usuario de prueba 1 cargó la clave de GitHub de los pedidos de lectores.").first(),
  ).toBeVisible();
  expect(await deviceHolds(page, KEY)).toBe(false);
  // ADR-0014: closed and opened again at once, while the closed one still plays its way out, the field typed in is
  // the one of the window now open.
  await page.getByRole("button", { name: "Reemplazar", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("button", { name: "Reemplazar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.locator("[inert] [id], [inert][id]").count()).toBe(0);
  await tryKey(page, "github_pat_otra5678");
  await expect(page.getByText("Clave de GitHub cargada.").last()).toBeVisible();
  await expect(
    page.getByText("Usuario de prueba 1 reemplazó la clave de GitHub de los pedidos de lectores.").first(),
  ).toBeVisible();
  await deleteKey(page);
  await page.reload();
  await expect(
    page.getByText("Usuario de prueba 1 borró la clave de GitHub de los pedidos de lectores.").first(),
  ).toBeVisible();
  await expect(page.getByText("Sin cargar", { exact: true })).toBeVisible();
  expect([await isFlat(page), errors]).toEqual([true, []]);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-CF-16 ADR-0049 §3: la clave se carga y se borra igual que en la compu", async ({ page }) => {
    const errors = await opened(page, e2eConfirmedPhoneToken);
    await loadKey(page, "Cargar", KEY);
    await expect(page.getByText("Cargada el 16/12/2026")).toBeVisible();
    expect(await deviceHolds(page, KEY)).toBe(false);
    await deleteKey(page);
    expect([await isFlat(page), errors]).toEqual([true, []]);
  });
});
