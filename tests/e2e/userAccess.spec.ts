// CU-19 RF-US-38, on the real backend: in Usuarios, choosing a person shows their roles, everything they can do and by which role,
// and what they cannot, with the mouse, the keyboard and on the phone.
import { expect, test } from "@playwright/test";
import { e2eNoRolesEmail } from "./e2eSession";
import { marked, markRow, press } from "./keyboardSteps";
import { signedIn } from "./signedIn";
import { choose, panel, PERSON } from "./userAccessSteps";

test("RF-US-38: qué puede y qué no, qué rol se lo da, buscarlo, y de ahí al rol", async ({ page }) => {
  await signedIn(page, "/users");
  await choose(page, PERSON);
  const access = panel(page);
  await expect(access.getByRole("region", { name: "Sus roles" })).toContainText("Mostrador");
  const can = access.getByRole("region", { name: "Puede", exact: true });
  const cannot = access.getByRole("region", { name: "No puede" });
  await expect(can.getByRole("listitem").filter({ hasText: "Armar una venta" })).toContainText(
    "Puede · Se lo da Mostrador",
  );
  await expect(cannot.getByRole("listitem").filter({ hasText: "Anular una venta" })).toContainText(
    "No puede",
  );

  await access.getByRole("radio", { name: /^Puede/ }).click();
  await expect(cannot).toHaveCount(0);
  await access.getByRole("radio", { name: "Todos" }).click();
  await access.getByPlaceholder("Buscá un permiso").fill("sugerencias");
  await expect(access.getByRole("listitem")).toHaveCount(1);
  await access.getByPlaceholder("Buscá un permiso").fill("no existe");
  await expect(access.getByText("Nada con «no existe»")).toBeVisible();
  await access.getByRole("button", { name: "Ver todos" }).click();
  await expect(can).toBeVisible();

  // The list stays at hand to go on to another person.
  await choose(page, e2eNoRolesEmail);
  await expect(access.getByText("Ninguno todavía")).toBeVisible();
  await expect(can).toContainText("Solo lo que puede cualquiera que entra");

  await choose(page, PERSON);
  await access.getByRole("button", { name: "Mostrador", exact: true }).click();
  await expect(page).toHaveURL(/\/roles\?role=/);
  await expect(page.getByRole("heading", { name: "Mostrador" })).toBeVisible();
});

test("RF-US-38 RF-TE-06 RF-TE-08: con las flechas y Enter se pasa de una persona a otra, y Tab va al buscador", async ({
  page,
}) => {
  await signedIn(page, "/users");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await markRow(page, PERSON);
  await press(page, "Enter");
  await expect(panel(page)).toContainText(PERSON);
  await press(page, "ArrowDown", "Enter");
  await expect(panel(page)).not.toContainText(PERSON);
  await expect(marked(page)).toHaveCount(1);
  await press(page, "Tab");
  await expect(page.getByPlaceholder("Buscá un permiso")).toBeFocused();
});

test.describe("el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-US-38: se abre en su página y vuelve a la lista", async ({ page }) => {
    await signedIn(page, "/users");
    await choose(page, PERSON);
    const own = page.getByRole("dialog", { name: "Qué puede hacer" });
    await expect(own.getByText("Puede · Se lo da Mostrador").first()).toBeVisible();
    await own.getByRole("button", { name: "Usuarios" }).click();
    await expect(own).toHaveCount(0);
    await expect(page.getByText("Quién puede entrar")).toBeVisible();
  });
});
