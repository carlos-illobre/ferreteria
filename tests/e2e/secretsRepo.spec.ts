// RF-CF-16 RF-LP-02 ADR-0049 §3 (S3 SRV-2): the GitHub project of the requests in Claves de servicios, next to its
// key, against the real backend, GitHub invented (server.mjs): changed, everyone with the permission is told on top,
// and put back for the other tests.
import { expect, test } from "@playwright/test";
import { e2eConfirmedToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test("RF-CF-16 RF-LP-02 (S3 SRV-2): en la compu, el proyecto de GitHub de los pedidos se cambia junto a su clave y todos se enteran", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await signedIn(page, "/secrets", e2eConfirmedToken);
  await expect(page.getByText("ejemplo/pedidos-de-lectores")).toBeVisible();
  const change = async (repo: string): Promise<void> => {
    await page.getByRole("button", { name: "Cambiar", exact: true }).click();
    await page.getByLabel("El proyecto", { exact: true }).fill(repo);
    await page.getByRole("button", { name: "Probar y guardar" }).click();
    await expect(page.getByText("Proyecto de GitHub guardado.").last()).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByText(repo, { exact: true })).toBeVisible();
  };
  await change("ejemplo/otro-proyecto");
  await expect(
    page
      .getByText(
        "Usuario de prueba 1 cambió el proyecto de GitHub de los pedidos de lectores a ejemplo/otro-proyecto.",
      )
      .first(),
  ).toBeVisible();
  // Back as it was, for the other tests.
  await change("ejemplo/pedidos-de-lectores");
  expect(errors).toEqual([]);
});
