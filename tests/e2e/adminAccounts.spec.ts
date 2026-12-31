// CU-01 RF-US-34 RF-US-35: who may sign in, against the real backend: «@gmail.com» already written, the advice for a
// mistyped domain, and the question before taking someone's access away.
import { expect, test, type Page, type Response } from "@playwright/test";
import { arrowTo } from "./keyboardSteps";
import { signedIn } from "./signedIn";

const saved = (page: Page, action: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/admin/${action}`) && response.ok());

test("RF-US-34: «@gmail.com» ya está puesto, y un dominio mal tipeado trae un consejo que se acepta con el teclado", async ({
  page,
}) => {
  await signedIn(page, "/users");
  const field = page.getByLabel("Correo", { exact: true });
  const ending = page.getByText("@gmail.com", { exact: true });
  const said = page.getByRole("status").filter({ hasText: "Se va a autorizar a" });
  const advice = page.getByRole("button", { name: /^¿Quisiste decir/ });
  await expect(ending).toBeVisible();
  await field.pressSequentially("usuario8");
  await expect(said).toHaveText("Se va a autorizar a usuario8@gmail.com");
  // The «@» takes the ending away without leaving the field, and deleting it brings it back.
  await field.press("@");
  await expect(ending).toBeHidden();
  await expect(field).toBeFocused();
  await field.press("Backspace");
  await expect(ending).toBeVisible();
  await field.fill("usuario8@gmail.com");
  await expect(said).toHaveText("Se va a autorizar a usuario8@gmail.com");
  await expect(advice).toBeHidden();
  // Stopped at «gmail.co»: after a pause it is no longer someone on the way to «gmail.com».
  await field.press("Backspace");
  await expect(advice).toHaveText("¿Quisiste decir usuario8@gmail.com?");
  await field.fill("usuario8@gmial.com");
  await expect(advice).toHaveText("¿Quisiste decir usuario8@gmail.com?");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await arrowTo(page, advice);
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("usuario8@gmail.com");
  await expect(field).toBeFocused();
  // Only advice: Enter adds what is written.
  await field.fill("usuario8@gmial.com");
  const isAdded = saved(page, "addUser");
  await field.press("Enter");
  await isAdded;
  await expect(field).toHaveValue("");
  const remove = page.getByRole("button", { name: "Quitar el acceso" });
  const row = page.locator("div").filter({ hasText: "usuario8@gmial.com" }).filter({ has: remove }).last();
  const isRemoved = saved(page, "removeUser");
  await row.getByRole("button", { name: "Quitar el acceso" }).click();
  await page
    .getByRole("dialog", { name: "¿Quitar el acceso?" })
    .getByRole("button", { name: "Quitar el acceso" })
    .click();
  await isRemoved;
});

for (const [where, viewport] of [
  ["la compu", { width: 1366, height: 768 }],
  ["el celular", { width: 390, height: 844 }],
] as const) {
  test(`RF-US-35: en ${where}, quitar el acceso pregunta antes, con el cursor en «Volver»; Esc no cambia nada`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await signedIn(page, "/users");
    let isSent = false;
    page.on("request", (request) => (isSent ||= request.url().endsWith("/api/admin/removeUser")));
    const email = "usuario2@ejemplo.com";
    const remove = page.getByRole("button", { name: "Quitar el acceso" });
    const row = page.locator("div").filter({ hasText: email }).filter({ has: remove }).last();
    const asking = page.getByRole("dialog", { name: "¿Quitar el acceso?" });
    await row.getByRole("button", { name: "Quitar el acceso" }).click();
    await expect(asking).toContainText(`${email} ya no va a poder entrar`);
    await expect(asking.getByRole("button", { name: "Volver" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(asking).toBeHidden();
    await row.getByRole("button", { name: "Quitar el acceso" }).click();
    await asking.getByRole("button", { name: "Volver" }).click();
    await expect(asking).toBeHidden();
    await expect(row).toBeVisible();
    expect(isSent).toBe(false);
  });
}
