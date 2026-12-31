// CU-02 Parámetros (/admin), Horario del local (/shop-hours) and Usuarios (/users): the approved look of the screens, their
// layers and states.
import { test, type Page } from "@playwright/test";
import { countdown } from "./countdown";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openAdmin = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/admin", { mode, ready: "Datos públicos" });
const press = (page: Page, section: string): Promise<void> =>
  page.locator("summary", { hasText: section }).click();
const openUsers = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/users", { mode, ready: "Quién puede entrar" });

// The first parameter, with its section open.
const first = async (page: Page): Promise<void> => {
  await press(page, "Precios");
  await page.getByLabel("Primero", { exact: true }).click();
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openAdmin(page, mode);
    await shot(page, "admin-default");
  });

  test(`shop hours, ${mode}`, async ({ page }) => {
    await open(page, "/shop-hours", { mode, ready: "Días y horas de atención" });
    await shot(page, "shop-hours-default");
  });

  test(`users, ${mode}`, async ({ page }) => {
    await openUsers(page, mode);
    await shot(page, "users-default");
  });
}

// ADR-0047 §3: only the copies and the activity, without the parameters.
test("without the parameters", async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("/|mock-permissions", '["backups.manage","audit.manage"]'),
  );
  await open(page, "/admin", { ready: "Copias de seguridad" });
  await shot(page, "admin-without-params");
});

// A section open: Ventas for the payment methods, Avisos for its field without a unit (RF-AN-10), Datos públicos for the end of the
// screen.
for (const [name, seen] of [
  ["Ventas", "Paso de venta de cada unidad"],
  ["Avisos", "Años que se guardan los errores revisados"],
  ["Datos públicos", "Correo de Privacidad"],
] as const) {
  test(`section ${name}`, async ({ page }) => {
    await openAdmin(page);
    await press(page, name);
    await page.getByText(seen, { exact: true }).scrollIntoViewIfNeeded();
    await shot(page, `admin-section-${name.toLowerCase().replaceAll(" ", "-").replaceAll("ú", "u")}`);
  });
}

test("add an account (phone: a sheet)", async ({ page }) => {
  test.skip(!isPhone());
  await openUsers(page);
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByRole("dialog", { name: "Autorizar un correo" }).waitFor();
  await shot(page, "admin-add-user");
});

// CU-19 RF-US-18 RF-US-29: a person's roles; a fixed one asks to confirm who gives it.
test("roles of a person", async ({ page }) => {
  await openUsers(page);
  await page.getByRole("button", { name: "Cambiar los roles" }).nth(1).click();
  await page.getByRole("checkbox", { name: /^\s*Administrador/ }).click();
  await shot(page, "admin-user-roles");
});

// CU-19 RF-US-20: one's own SuperAdministrador shows, but does not untick.
test("own roles", async ({ page }) => {
  await openUsers(page);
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
    // CU-02: folded, its section says it too.
    await press(page, "Precios");
    await shot(page, "admin-changed-folded");
  });

  test("invalid", async ({ page }) => {
    await first(page);
    await page.getByLabel("Primero", { exact: true }).fill("-5");
    await shot(page, "admin-invalid");
    // RF-GE-14: «Guardar» says what to look at.
    await page.getByRole("button", { name: isPhone() ? "Guardar" : "Guardar cambios", exact: true }).click();
    await page.getByText("Revisá «Primero» (Precios).").waitFor();
    await shot(page, "admin-invalid-said");
  });

  // RF-PN-07: past its maximum («entre 0 y 50»), said like under the minimum.
  test("over the maximum", async ({ page }) => {
    await press(page, "Procesos");
    const field = page.getByLabel("Versiones anteriores que se guardan", { exact: true });
    await field.scrollIntoViewIfNeeded();
    await field.fill("80");
    await page.getByText("Tiene que ser entre 0 y 50").waitFor();
    await shot(page, "admin-over-max");
  });

  test("email not valid", async ({ page }) => {
    await openUsers(page);
    if (isPhone()) {
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
      await page.getByPlaceholder("correo").fill("usuario1@");
      await page.getByRole("button", { name: "Autorizar" }).click();
    } else {
      await page.getByPlaceholder("correo").fill("usuario1@");
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
    }
    await shot(page, "admin-email-invalid");
  });
});

// RF-US-29: a change of power asks to confirm who makes it over the screen: the fingerprint on the phone; on the
// computer, a code for the phone, and how it went (the mocks' ?confirmar=; tapping the sample code plays the phone).
const confirmGate = async (page: Page, how: string): Promise<void> => {
  await open(page, `/users?confirmar=${how}`, { ready: "Quién puede entrar" });
  await page.getByRole("button", { name: "Cambiar los roles" }).nth(1).click();
  await page.getByRole("checkbox", { name: /^\s*Administrador/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
  await page.getByRole("dialog", { name: "Confirmá que sos vos" }).waitFor();
};
test("confirm a change of power", async ({ page }) => {
  await confirmGate(page, "approved");
  await shot(page, "admin-confirm", { mask: await countdown(page) });
});

// RF-US-33: on the phone, registering it comes first; the computer says how to begin.
test("confirm a change of power without a fingerprint", async ({ page }) => {
  await confirmGate(page, "noFingerprint");
  if (isPhone()) {
    await page.getByRole("button", { name: "Confirmar con la huella" }).click();
    await page.getByText("Primero registrá tu huella").waitFor();
  }
  await shot(page, "admin-confirm-no-fingerprint", { mask: await countdown(page) });
});

for (const [how, text] of [
  ["refused", "En el celular pusiste que no"],
  ["otherAccount", "Ese celular tiene otra cuenta"],
] as const) {
  test(`confirm a change of power: ${how}`, async ({ page }) => {
    test.skip(isPhone());
    await confirmGate(page, how);
    await page.getByRole("button", { name: "Código para confirmar" }).click();
    await page.getByText(text).waitFor();
    await shot(page, `admin-confirm-${how === "refused" ? "refused" : "other-account"}`);
  });
}

// RF-CF-16 ADR-0049 §4: «Datos públicos», the last section; with what is typed not valid.
test("public data not valid", async ({ page }) => {
  await open(page, "/admin?public=empty", { ready: "Datos públicos" });
  await press(page, "Datos públicos");
  const box = page.getByLabel("Correo de Privacidad");
  await box.fill("consultas@");
  await page.getByText("Tiene que ser un correo").waitFor();
  // Always seen from the same place, however far the section had opened when the cursor went into it.
  await box.evaluate((input) => input.scrollIntoView({ block: "center", behavior: "instant" }));
  await shot(page, "admin-public-data-invalid");
});
