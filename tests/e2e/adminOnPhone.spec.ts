// RF-GE-13 RF-GE-14 RF-US-22: Parámetros and Horario del local on the phone, and the old address.
import { expect, test, type Locator, type Route } from "@playwright/test";
import { signedIn } from "./signedIn";
import { e2eNoRolesToken } from "./e2eSession";

const me = (permissions: string[]) => async (route: Route) => {
  const answer = await route.fetch();
  const body = (await answer.json()) as Record<string, unknown>;
  await route.fulfill({ response: answer, json: { ...body, permissions } });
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
    await late.fill("-4");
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
    await signedIn(page, "/admin");
    await page.getByRole("tab", { name: "Horario del local" }).click();
    const monday = page.getByText("Lunes", { exact: true }).locator("..");
    for (let tap = 0; tap < 20; tap++) await monday.getByRole("button", { name: "Más" }).first().click();
    let isSent = false;
    page.on("request", (request) => (isSent ||= request.url().endsWith("/shopHours")));
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page.getByText("Revisá el lunes.")).toBeVisible();
    expect(isSent).toBe(false);
    await page.evaluate(() => history.back());
    const question = page.getByRole("dialog", { name: "¿Descartar los cambios?" });
    await question.getByRole("button", { name: "Volver" }).click();
    await expect(page).toHaveURL(/\/shop-hours$/);
    await page.evaluate(() => history.back());
    await question.getByRole("button", { name: "Descartar" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });
});

test("RF-US-22: la dirección de antes lleva a Usuarios y «atrás» vuelve a donde estaba", async ({ page }) => {
  await page.route("**/api/login/account", me(["users.manage"]));
  await signedIn(page, "/settings", e2eNoRolesToken);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/users$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/settings$/);
});
