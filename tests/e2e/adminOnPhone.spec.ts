// RF-GE-13 RF-GE-14 RF-US-22: Parámetros, with the shop's hours, on the phone, and the old address.
import { expect, test, type APIRequestContext, type Locator, type Route } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { pressSection } from "./paramSections";
import { signedIn } from "./signedIn";
import { e2eNoRolesToken } from "./e2eSession";

// Asked once, before any page: what a page asked for goes away with it, half answered.
const me = async (request: APIRequestContext, token: string, permissions: string[]) => {
  const headers = { Cookie: `__Host-session=${token}`, "X-Api-Version": String(apiVersion) };
  const answer = await request.get("/api/login/account", { headers });
  const account = { ...((await answer.json()) as Record<string, unknown>), permissions };
  return (route: Route): Promise<void> => route.fulfill({ json: account });
};

const edges = (piece: Locator): Promise<{ top: number; bottom: number }> =>
  piece.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-GE-14: lo inválido se dice y «Guardar» lleva a él, a la vista", async ({ page }) => {
    await signedIn(page, "/admin");
    const late = page.getByLabel("Pedido atrasado después de", { exact: true });
    await pressSection(page, "Compras");
    await late.fill("-4");
    await pressSection(page, "Precios");
    await page.getByLabel("Primero", { exact: true }).fill("310");
    const save = page.getByRole("button", { name: "Guardar", exact: true });
    await expect(save).toBeInViewport();
    await save.click();
    await expect(page.getByText("Revisá «Pedido atrasado después de» (Compras).")).toBeInViewport();
    await expect(late).toBeFocused();
    expect((await edges(late)).bottom).toBeLessThanOrEqual((await edges(save)).top);
  });

  test("RF-GE-13: el horario sin guardar pregunta al volver atrás, y un día mal no se guarda", async ({
    page,
  }) => {
    await signedIn(page, "/users");
    await page.getByRole("tab", { name: "Parámetros" }).click();
    await pressSection(page, "Horario del local");
    const monday = page.getByText("Lunes", { exact: true }).locator("..");
    for (let tap = 0; tap < 20; tap++) await monday.getByRole("button", { name: "Más" }).first().click();
    let isSent = false;
    page.on("request", (request) => (isSent ||= request.url().endsWith("/shopHours")));
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page.getByText("Revisá el lunes (Horario del local).")).toBeVisible();
    expect(isSent).toBe(false);
    await page.evaluate(() => history.back());
    const question = page.getByRole("dialog", { name: "¿Descartar los cambios?" });
    await question.getByRole("button", { name: "Volver" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.evaluate(() => history.back());
    await question.getByRole("button", { name: "Descartar" }).click();
    await expect(page).toHaveURL(/\/users$/);
  });

  test("RF-CF-04: la dirección de antes del horario lleva a su sección, abierta", async ({ page }) => {
    await signedIn(page, "/shop-hours");
    await expect(page).toHaveURL(/\/admin\?section=hours$/);
    await expect(page.getByText("Lunes", { exact: true })).toBeInViewport();
  });
});

test("RF-US-22: la dirección de antes lleva a Usuarios y «atrás» vuelve a donde estaba", async ({
  page,
  request,
}) => {
  await page.route("**/api/login/account", await me(request, e2eNoRolesToken, ["users.manage"]));
  await signedIn(page, "/settings", e2eNoRolesToken);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/users$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/settings$/);
});
