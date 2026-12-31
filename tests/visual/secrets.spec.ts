// P-23 Claves de servicios (/secrets, RF-CF-16, ADR-0049 §3): the approved look of the screen, its windows and its
// states. The mock backend takes the state from ?secrets=<scenario>; a key with «vencida» in it is refused.
import { test, type Page } from "@playwright/test";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openSecrets = (page: Page, query = "", mode: Mode = "light"): Promise<void> =>
  open(page, `/secrets${query}`, { mode, ready: "Las claves" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openSecrets(page, "", mode);
    await shot(page, "secrets-default");
  });
}

// ADR-0049 §3.6: only in the server's configuration; RF-LP-02: the GitHub key waits for the project.
for (const [query, name] of [
  ["?secrets=server", "secrets-server"],
  ["?secrets=empty", "secrets-empty"],
]) {
  test(`state ${name}`, async ({ page }) => {
    await openSecrets(page, query);
    await shot(page, name);
  });
}

// RF-CF-27: the day it expires; near it or past it, the steps to renew it.
for (const state of ["year", "expiring", "expired"]) {
  test(`a key that expires, ${state}`, async ({ page }) => {
    await openSecrets(page, `?secrets=${state}`);
    await shot(page, `secrets-${state}`);
  });
}

for (const [state, name] of [
  ["expiring", "secrets-renew"],
  ["expired", "secrets-renew-new"],
]) {
  test(`how to get another, ${state}`, async ({ page }) => {
    await openSecrets(page, `?secrets=${state}`);
    await page.getByRole("button", { name: "Cómo renovarla" }).click();
    await page.getByRole("dialog").waitFor();
    await shot(page, String(name));
  });
}

test("load a key", async ({ page }) => {
  await openSecrets(page, "?secrets=missing");
  await page.getByRole("button", { name: "Cargar", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await shot(page, "secrets-load");
});

// ADR-0049 §3.5: the test fails, nothing is kept and the screen says why.
test("a key refused", async ({ page }) => {
  await openSecrets(page);
  await page.getByRole("button", { name: "Reemplazar" }).click();
  await page.getByLabel("La clave", { exact: true }).fill("clave-vencida");
  await page.getByRole("button", { name: "Probar y guardar" }).click();
  await page.getByText("no aceptó").waitFor();
  await shot(page, "secrets-refused");
});

// S3 SRV-2: the GitHub project of the requests, next to its key: changed in its own window, tested first.
test("change the project", async ({ page }) => {
  await openSecrets(page);
  // The business Gmail, the last row, has its own.
  await page.getByRole("button", { name: "Cambiar", exact: true }).first().click();
  await page.getByRole("dialog").waitFor();
  await shot(page, "secrets-repo");
});

test("delete asks first", async ({ page }) => {
  await openSecrets(page);
  await page.getByRole("button", { name: "Borrar", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await shot(page, "secrets-delete");
});

// ADR-0034 §1 and §7, RF-CF-29: the model chosen without its key; in use with a free account, its warning and how it has been
// going; with a paid one and few attempts yet.
for (const [state, name] of [
  ["aiNoKey", "secrets-ai-no-key"],
  ["aiFree", "secrets-ai-free"],
  ["aiPaid", "secrets-ai-paid"],
]) {
  test(`the reading of photos, ${state}`, async ({ page }) => {
    await openSecrets(page, `?secrets=${state}`);
    await page.getByRole("heading", { name: "Cómo anda la lectura" }).scrollIntoViewIfNeeded();
    await shot(page, String(name));
  });
}

test("choose the AI model", async ({ page }) => {
  await openSecrets(page);
  await page.getByRole("button", { name: "Elegir el modelo" }).click();
  await page.getByRole("dialog").getByRole("radio", { name: "Gratis" }).click();
  await shot(page, "secrets-ai-model");
});

// CU-28 RF-CR-04 RF-CR-12: the business Gmail, the last row: each of its states, and how a mail of tests would have gone.
for (const state of ["noClient", "disconnected", "connected", "tested", "notSent", "closed"]) {
  test(`the business Gmail, ${state}`, async ({ page }) => {
    await openSecrets(page, `?gmail=${state}`);
    await page.getByText("Gmail del negocio", { exact: true }).scrollIntoViewIfNeeded();
    await shot(page, `secrets-gmail-${state}`);
  });
}

test("the business Gmail: loading its keys", async ({ page }) => {
  await openSecrets(page, "?gmail=noClient");
  await page.getByRole("button", { name: "Cargar las claves" }).click();
  await page.getByRole("dialog").waitFor();
  await shot(page, "secrets-gmail-keys");
});

test("the business Gmail: how a mail of tests would have gone", async ({ page }) => {
  await openSecrets(page, "?gmail=notSent");
  await page.getByRole("button", { name: "Ver cómo salía" }).click();
  await page.getByRole("dialog").waitFor();
  await shot(page, "secrets-gmail-preview");
});

test("the business Gmail: disconnecting asks first", async ({ page }) => {
  await openSecrets(page, "?gmail=connected");
  await page.getByRole("button", { name: "Desconectar" }).click();
  await page.getByRole("dialog").waitFor();
  await shot(page, "secrets-gmail-disconnect");
});
