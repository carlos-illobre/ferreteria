// CU-02 Administración (/admin): the approved look of the screen, its views, layers and states.
import { accountMark } from "../../src/frontend/domain/KeptForPerson/accountMark";
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openAdmin = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/admin", { mode, ready: "Quién puede entrar" });

// The first parameter, in sight on both devices.
const first = (page: Page): Promise<void> => page.getByLabel("Primero", { exact: true }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openAdmin(page, mode);
    await shot(page, "admin-default");
  });
}

// The computer shows one group of parameters at a time; the phone has them all, one under the other.
// Stock, Compras and Avisos are the same grid of single values as the foot of Precios: only
// the groups with a look of their own (sets of values, the categories), Compras for the AI cap and the shop's hours (RF-CF-04);
// Procesos, the earlier versions kept of each diagram (CU-22 RF-PN-07); Avisos, for its field without a unit (RF-AN-10).
for (const group of ["Ventas", "Compras", "Avisos", "Costos fijos", "Horario del local", "Procesos"]) {
  test(`group ${group}`, async ({ page }) => {
    test.skip(isPhone());
    await openAdmin(page);
    await page.getByRole("radio", { name: group }).click();
    await shot(page, `admin-group-${group.toLowerCase().replaceAll(" ", "-")}`);
  });
}

test("add an account (phone: a sheet)", async ({ page }) => {
  test.skip(!isPhone());
  await openAdmin(page);
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByRole("dialog", { name: "Autorizar un correo" }).waitFor();
  await shot(page, "admin-add-user");
});

// CU-19 RF-US-18 RF-US-29: a person's roles; a fixed one asks to confirm who gives it.
test("roles of a person", async ({ page }) => {
  await openAdmin(page);
  await page.getByRole("button", { name: "Cambiar los roles" }).nth(1).click();
  await page.getByRole("checkbox", { name: /^\s*Administrador/ }).click();
  await shot(page, "admin-user-roles");
});

// CU-19 RF-US-20: one's own SuperAdministrador shows, but does not untick.
test("own roles", async ({ page }) => {
  await openAdmin(page);
  await page.getByRole("button", { name: "Cambiar los roles" }).first().click();
  await page.getByRole("dialog", { name: "Tus roles" }).waitFor();
  await shot(page, "admin-own-roles");
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openAdmin(page));

  test("changed", async ({ page }) => {
    await first(page);
    await page.getByLabel("Primero", { exact: true }).fill("350");
    await shot(page, "admin-changed");
  });

  test("invalid", async ({ page }) => {
    await first(page);
    await page.getByLabel("Primero", { exact: true }).fill("-5");
    await shot(page, "admin-invalid");
  });

  // RF-PN-07: past its maximum («entre 0 y 50»), said like under the minimum.
  test("over the maximum", async ({ page }) => {
    if (!isPhone()) await page.getByRole("radio", { name: "Procesos" }).click();
    const field = page.getByLabel("Versiones anteriores que se guardan", { exact: true });
    await field.scrollIntoViewIfNeeded();
    await field.fill("80");
    await page.getByText("Tiene que ser entre 0 y 50").waitFor();
    await shot(page, "admin-over-max");
  });

  test("email not valid", async ({ page }) => {
    if (isPhone()) {
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
      await page.getByPlaceholder("correo@gmail.com").fill("juan");
      await page.getByRole("button", { name: "Autorizar" }).click();
    } else {
      await page.getByPlaceholder("correo@gmail.com").fill("juan");
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
    }
    await shot(page, "admin-email-invalid");
  });
});

// RF-US-29: a change of power asks to confirm who makes it over the screen: the fingerprint on the phone, Google on
// the computer. Back from Google (?google=<result>, as the server sends the browser back): asking again (not
// confirmed), ready to save, or another account. Only for a change this tab kept before going (audit UI-7).
const confirmStates = [
  ["notConfirmed", "admin-confirm"],
  ["confirmed", "admin-confirm-ready"],
  ["otherAccount", "admin-confirm-other-account"],
] as const;

for (const [result, name] of confirmStates) {
  test(`confirm a change of power: ${result}`, async ({ page }) => {
    test.skip(isPhone() && result !== "notConfirmed");
    // Kept with whose it is (personValue, S6 UI-2): the mocks' account.
    await page.addInitScript((who) => {
      const kept = {
        path: "/api/admin/giveRole",
        body: '{"email":"usuario2@ejemplo.com","roleId":"admin"}',
        key: "k",
      };
      sessionStorage.setItem("/|powerAction", JSON.stringify({ who, value: JSON.stringify([kept]) }));
    }, accountMark("usuario1@ejemplo.com"));
    await open(page, `/admin?google=${result}`, { ready: "Quién puede entrar" });
    await page.getByRole("dialog", { name: "Confirmá que sos vos" }).waitFor();
    await shot(page, name);
  });
}

// RF-CF-16 ADR-0049 §4: «Datos públicos», one more group (a tab on the computer, a card on the phone); empty and
// with what is typed not valid.
const publicData = async (page: Page): Promise<void> => {
  if (isPhone()) await page.getByRole("heading", { name: "Datos públicos" }).scrollIntoViewIfNeeded();
  else await page.getByRole("radio", { name: "Datos públicos" }).click();
};

test("public data", async ({ page }) => {
  await openAdmin(page);
  await publicData(page);
  await shot(page, "admin-public-data");
});

test("public data not valid", async ({ page }) => {
  await open(page, "/admin?public=empty", { ready: "Quién puede entrar" });
  await publicData(page);
  await page.getByLabel("Correo de Privacidad").fill("consultas@");
  await shot(page, "admin-public-data-invalid");
});

// RF-AU-15 RF-AU-16 (CU-21): how long the activity is kept; lowering the years says first from when it deletes; while
// it waits, the card and the notice on top say so (?audit=lowered).
const keeping = async (page: Page): Promise<void> =>
  page.getByRole("heading", { name: "Actividad", exact: true }).scrollIntoViewIfNeeded();

test("activity kept, lowering", async ({ page }) => {
  await openAdmin(page);
  await keeping(page);
  await page.getByRole("button", { name: "Cambiar", exact: true }).click();
  await page.getByLabel("Se guarda", { exact: true }).fill("3");
  await page.getByLabel("Se guarda", { exact: true }).blur();
  await page.getByText("Se borrará la actividad").waitFor();
  await shot(page, "admin-activity-lowering");
});

test("activity kept, lowered", async ({ page }) => {
  await open(page, "/admin?audit=lowered", { ready: "Quién puede entrar" });
  await keeping(page);
  await shot(page, "admin-activity-lowered");
});

// S4 UI-6, UI-7: someone changed the numbers since the card was shown: nothing is saved and it says so.
test("activity kept, changed meanwhile", async ({ page }) => {
  await open(page, "/admin?audit=stale", { ready: "Quién puede entrar" });
  await keeping(page);
  await page.getByRole("button", { name: "Cambiar", exact: true }).click();
  await page.getByLabel("Se guarda", { exact: true }).fill("8");
  await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
  await page.getByText("Otra persona cambió cuánto se guarda la actividad", { exact: false }).waitFor();
  await shot(page, "admin-activity-stale");
});
