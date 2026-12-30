// P-23 RF-CF-16 RF-US-29 ADR-0049 §3 (plan T3): the secrets screen against the real backend, GitHub invented
// (server.mjs): on the computer, loading a key asks to confirm who acts before the key leaves the screen, so it never
// waits on the device; then a key GitHub does not take, a classic one, one without the issues, one kept, replaced and deleted, each
// telling everyone with the permission on top. On the phone, kept and deleted. No errors and no sideways scroll.
import { expect, test, type Page } from "@playwright/test";
import { e2eConfirmedPhoneToken, e2eConfirmedToken } from "./e2eSession";
import { deviceHolds, KEY, opened, tryKey } from "./secretsPage";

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

test("RF-US-29 ADR-0049 §3.1: en la compu, «Cargar» pide confirmar antes de escribir la clave; cancelado, no se abre", async ({
  page,
}) => {
  const errors = await opened(page);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
  await expect(gate.getByRole("img", { name: "Código para confirmar" })).toBeVisible();
  await expect(page.getByLabel("La clave", { exact: true })).toHaveCount(0);
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("No se hizo el cambio")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

// The anomaly, the steps it opens with GitHub in a tab of its own, and the window to replace the key from them.
const renewed = async (page: Page, isPhone = false): Promise<void> => {
  await loadKey(page, "Cargar", "github_pat_vence1");
  await expect(page.getByText("Vence el 26/12/2026")).toBeVisible();
  await page.goto("/anomalies");
  await page
    .getByText(/^La clave de GitHub .+ vence el 26\/12\/2026/)
    .first()
    .click();
  await page.getByRole("button", { name: "Cómo renovarla" }).click();
  const steps = page.getByRole("dialog", { name: "Renovar la clave de GitHub" });
  const link = steps.getByRole("link", { name: "tus claves de GitHub" });
  await expect(link).toHaveAttribute("href", "https://github.com/settings/personal-access-tokens");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(await isFlat(page)).toBe(true);
  await steps.getByRole("button", { name: "Reemplazar" }).click();
  await expect(page.getByLabel("La clave", { exact: true })).toBeVisible();
  await tryKey(page, KEY);
  await expect(page.getByText("Clave de GitHub cargada.").last()).toBeVisible();
  await expect(page.getByText(/vence el 26\/12\/2026/i)).toHaveCount(0);
  await page.goto("/anomalies");
  // Closed by itself, it is among the reviewed ones: the computer lists them from the start, the phone on asking.
  if (isPhone) await page.getByRole("button", { name: "Ver revisadas" }).click();
  await page
    .getByText(/^La clave de GitHub .+ vence el 26\/12\/2026/)
    .first()
    .click();
  await expect(page.getByText(/^Dejó de valer el 16\/12: cambió la clave/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Marcar revisada" })).toHaveCount(0);
  await page.goto("/secrets");
  await deleteKey(page);
};

test("RF-CF-27: en la compu, la anomalía de una clave por vencer lleva a los pasos y abre «Reemplazar»", async ({
  page,
}) => {
  const errors = await opened(page, e2eConfirmedToken);
  await renewed(page);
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

  test("RF-CF-27: la anomalía de una clave por vencer lleva a los pasos y abre «Reemplazar»", async ({
    page,
  }) => {
    const errors = await opened(page, e2eConfirmedPhoneToken);
    await renewed(page, true);
    expect(errors).toEqual([]);
  });

  test("RF-CF-16 ADR-0049 §3: la clave se carga y se borra igual que en la compu", async ({ page }) => {
    const errors = await opened(page, e2eConfirmedPhoneToken);
    await loadKey(page, "Cargar", KEY);
    await expect(page.getByText("Cargada el 16/12/2026")).toBeVisible();
    expect(await deviceHolds(page, KEY)).toBe(false);
    await deleteKey(page);
    expect([await isFlat(page), errors]).toEqual([true, []]);
  });
});
