// CU-20 «Copias de seguridad», RF-CF-12 (plan C16): the part of Administración against the real backend. The server of
// these tests has no copies configured (no BACKUP_APP nor BACKUP_ENVIRONMENT), so the card says so and offers no
// button, on the computer and on the phone, without errors on the page.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const unconfigured = async (page: Page, token?: string): Promise<void> => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const answered = page.waitForResponse((response) => response.url().endsWith("/api/backup/backups"));
  await signedIn(page, "/admin", token);
  expect((await answered).status()).toBe(200);
  await expect(page.getByText("Las copias no están configuradas en el servidor.")).toBeVisible();
  await expect(page.getByText("Sin configurar", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Conectar Google Drive" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hacer una copia ahora" })).toHaveCount(0);
  expect(errors).toEqual([]);
};

test("CU-20: en la compu, sin las copias configuradas en el servidor, la tarjeta lo dice y no ofrece botones", async ({
  page,
}) => {
  await unconfigured(page);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("CU-20: sin las copias configuradas en el servidor, la tarjeta lo dice y no ofrece botones", async ({
    page,
  }) => {
    await unconfigured(page, e2ePhoneToken);
  });
});
