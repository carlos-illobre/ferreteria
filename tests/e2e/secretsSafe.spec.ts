// ADR-0049 §3.1 RF-CF-16 (S3 PAN-1 PAN-3 PAN-4 PAN-5): the key lives only in its open load window. One that could
// not be sent stays there, never in a notice; «Salir» leaves nothing to retry; the field asks no password manager to
// keep it; neither the window's way out nor a page that leaves or hides holds it.
import { expect, test } from "@playwright/test";
import { e2eConfirmedToken } from "./e2eSession";
import { deviceHolds, KEY, opened, tryKey } from "./secretsPage";

test("ADR-0049 §3.1 RF-CF-16 S3 PAN-3: el campo de la clave no le ofrece al navegador ni a un gestor de contraseñas guardarla", async ({
  page,
}) => {
  await opened(page, e2eConfirmedToken);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  const field = page.getByLabel("La clave", { exact: true });
  const marks = await field.evaluate((input) =>
    [
      "type",
      "autocomplete",
      "spellcheck",
      "data-1p-ignore",
      "data-lpignore",
      "data-bwignore",
      "data-form-type",
    ].map((name) => input.getAttribute(name)),
  );
  expect(marks).toEqual(["password", "off", "false", "", "true", "", "other"]);
  expect(await page.locator("[data-1p-ignore]").count()).toBe(1);
});

test("ADR-0049 §3.1 RF-CF-16 S3 PAN-1 PAN-4: sin conexión la clave no se guarda: lo dice la ventana; cancelada, nada queda para reintentar", async ({
  page,
}) => {
  const errors = await opened(page, e2eConfirmedToken);
  const saves: string[] = [];
  await page.route("**/api/secrets/save", (route) => {
    saves.push(route.request().url());
    return route.abort("internetdisconnected");
  });
  // S3 PAN-4: every node the page adds, as it is added: the way out's copy among them.
  await page.evaluate(() => {
    const seen: string[] = [];
    (globalThis as unknown as { seen: string[] }).seen = seen;
    new MutationObserver((changes) =>
      changes.forEach((change) =>
        change.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement)
            node.querySelectorAll("input").forEach((input) => seen.push(input.value));
        }),
      ),
    ).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await tryKey(page, KEY);
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("No se pudo guardar la clave. Revisá la conexión y tocá «Probar y guardar» otra vez."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  await expect(page.getByLabel("La clave", { exact: true })).toHaveValue(KEY);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toHaveCount(0);
  await page.unroute("**/api/secrets/save");
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  const seen = await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen);
  expect([seen.length > 0, seen.some((value) => value.includes(KEY))]).toEqual([true, false]);
  expect([saves.length, await deviceHolds(page, KEY), errors]).toEqual([1, false, []]);
  await expect(page.getByText("Sin cargar", { exact: true })).toBeVisible();
});

test("RF-GE-05 S3 PAN-1: «Salir» se lleva los avisos con «Reintentar»: quien entra después no puede mandar nada del anterior", async ({
  page,
}) => {
  // The session stays on the server: the other tests sign in with it.
  await page.route("**/api/login/signOut", (route) => route.fulfill({ json: {} }));
  await opened(page, e2eConfirmedToken);
  await page.route("**/api/secrets/prepare", (route) => route.abort("internetdisconnected"));
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await expect(page.getByText(/^Abrir la carga de la clave\. No sabemos si se hizo/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  // It asks first (S11 NEW-7).
  await page
    .getByRole("dialog", { name: "Falta guardar algo antes de salir" })
    .getByRole("button", { name: "Salir igual" })
    .click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
});

test("ADR-0049 §3.1 S3 PAN-5: si la página se va o se esconde con la ventana abierta, la ventana se cierra y la clave se va con ella", async ({
  page,
}) => {
  await opened(page, e2eConfirmedToken);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await page.getByLabel("La clave", { exact: true }).fill(KEY);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await page.getByLabel("La clave", { exact: true }).fill(KEY);
  await page.evaluate(() => dispatchEvent(new Event("beforeunload")));
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
