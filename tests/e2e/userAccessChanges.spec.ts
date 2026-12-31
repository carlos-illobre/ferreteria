// CU-19 RF-US-38 RF-US-24, on the real backend: «Qué puede hacer» follows what changes, here, on another device or while the page was
// hidden; only the SuperAdministrador gets it; and Roles opened by the address of a role. The account without roles is used, and
// ends without them again.
import { expect, test } from "@playwright/test";
import { e2eConfirmedToken, e2eNoRolesEmail, e2eNoRolesToken } from "./e2eSession";
import { signedIn } from "./signedIn";
import { choose, otherDevice, panel, pathOf, PERSON, post, roleId, turn } from "./userAccessSteps";

test("RF-US-38 RF-US-24: muestra cómo quedó al cambiarle los roles, acá o en otro dispositivo", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/users");
  await choose(page, e2eNoRolesEmail);
  const access = panel(page);
  await access.getByRole("button", { name: "Cambiar sus roles" }).click();
  await page.getByRole("checkbox", { name: /^\s*Mostrador/ }).click();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(access.getByText("Puede · Se lo da Mostrador").first()).toBeVisible();

  const other = await otherDevice(browser, e2eConfirmedToken);
  await post(other, "takeRole", await roleId(other, "Mostrador"));
  await expect(access.getByText("Ninguno todavía")).toBeVisible();
  await expect(page.locator("[data-mark]").filter({ hasText: e2eNoRolesEmail })).toContainText("Sin roles");
  await other.context().close();
});

test("RF-US-38 RF-US-24: con la pestaña escondida le cambian los roles; al volver muestra los de ahora", async ({
  page,
  browser,
}) => {
  const other = await otherDevice(browser, e2eConfirmedToken);
  await post(other, "giveRole", "admin");
  try {
    await signedIn(page, "/users");
    await choose(page, e2eNoRolesEmail);
    const roles = page.getByRole("region", { name: "Sus roles" });
    await expect(roles).toContainText("Administrador");
    await turn(page, "hidden");
    await post(other, "takeRole", "admin");
    // Its own events are over: only being seen again may bring it.
    await turn(page, "visible");
    await expect(roles).toContainText("Ninguno todavía");
  } finally {
    await post(other, "takeRole", "admin");
    await other.context().close();
  }
});

test("RF-US-38 RF-US-22: /roles?role= sin permiso no muestra nada del rol; con un id inventado, el primero", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/roles?role=inventado%3Cb%3E");
  await expect(
    page.getByRole("heading", { name: "Mostrador" }).or(page.getByText("Administrador").first()).first(),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("inventado");
  const baseURL = String(test.info().project.use.baseURL);
  const other = await (await browser.newContext({ baseURL, serviceWorkers: "block" })).newPage();
  const asked: string[] = [];
  other.on("request", (request) => asked.push(new URL(request.url()).pathname));
  await signedIn(other, "/roles?role=admin", e2eNoRolesToken);
  await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  expect(asked).not.toContain("/api/roles/roles");
  expect((await other.request.get("/api/roles/roles")).status()).toBe(403);
  await other.context().close();
});

test("RF-US-38 RF-US-17: solo un SuperAdministrador: a los demás no se les ofrece ni se les manda, y a quien se lo sacan se le va", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/users", e2eConfirmedToken);
  await post(page, "giveRole", "admin");
  const path = await pathOf(page);
  expect((await page.request.get(path)).status()).toBe(200);
  const other = await otherDevice(browser, e2eNoRolesToken);
  await expect(other.getByText(PERSON)).toBeVisible();
  await expect(other.locator("[data-mark-main]")).toHaveCount(0);
  await expect(other.getByText(/Tocá a una persona/)).toHaveCount(0);
  expect((await other.request.get(path)).status()).toBe(403);

  // Made SuperAdministrador, the open screen offers it; giving oneself a role opens it again with the same person.
  await post(page, "giveRole", "superAdmin");
  await choose(other, e2eNoRolesEmail);
  const own = panel(other, "Qué podés hacer");
  await own.getByRole("button", { name: "Cambiar tus roles" }).click();
  await other.getByRole("checkbox", { name: /^\s*Mostrador/ }).click();
  await other.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(own.getByText("Podés · Te lo da Mostrador").first()).toBeVisible();

  await choose(other, PERSON);
  await expect(panel(other)).toContainText("Puede · Se lo da Mostrador");
  await post(page, "takeRole", "superAdmin");
  await expect(panel(other)).toHaveCount(0);
  await expect(other.locator("[data-mark-main]")).toHaveCount(0);
  expect((await other.request.get(path)).status()).toBe(403);
  await other.context().close();
  await post(page, "takeRole", "admin");
  await post(page, "takeRole", await roleId(page, "Mostrador"));
});
