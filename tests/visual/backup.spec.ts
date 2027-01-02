// CU-20 P-31 «Copias de seguridad» (/backups): the approved look of the screen
// of its settings, of its question and of its states. The mock backend takes the state from ?backup=<scenario>; back from Google,
// the server sends ?drive=<result>.
import { test, type Page } from "@playwright/test";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openBackup = (page: Page, query = "", mode: Mode = "light"): Promise<void> =>
  open(page, `/backups${query}`, { mode, ready: "Copias de seguridad" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openBackup(page, "", mode);
    await shot(page, "backup-default");
  });
}

// CU-20: without the environment on the server, no button; without Drive, «Conectar Google Drive».
const states = [
  ["?backup=unconfigured", "backup-unconfigured"],
  // RF-CF-23: preproduction makes no copies: no button, its notices and why there are none.
  ["?ambiente=preproduccion&backup=noCopies", "backup-no-copies"],
  ["?backup=disconnected", "backup-disconnected"],
  ["?backup=several", "backup-several"],
  ["?backup=running", "backup-running"],
  // RF-CF-12: each reason in plain words.
  ["?backup=failed", "backup-failed"],
  // ADR-0048 §3: back from Google, what came of it; the first time, «Mové la carpeta…» until the first good copy.
  ["?drive=connected", "backup-back-connected"],
  ["?backup=disconnected&drive=otherAccount", "backup-back-other-account"],
  ["?backup=disconnected&drive=notConnected", "backup-back-cancelled"],
] as const;

for (const [query, name] of states) {
  test(`state ${name}`, async ({ page }) => {
    await openBackup(page, query);
    await shot(page, name);
  });
}

test("a copy already running", async ({ page }) => {
  await openBackup(page, "?backup=busy");
  await page.getByRole("button", { name: "Hacer una copia ahora" }).click();
  await page.getByText("Ya se está haciendo una copia.").waitFor();
  await shot(page, "backup-busy");
});

test("disconnect asks first", async ({ page }) => {
  await openBackup(page);
  await page.getByRole("button", { name: "Desconectar" }).click();
  await page.getByRole("dialog", { name: "Desconectar Google Drive" }).waitFor();
  await shot(page, "backup-disconnect");
});

// RF-CF-04 RF-CF-32 ADR-0048 §8 §18: what is chosen and what it would take; a changed setting stands out; one out of its range
// says it.
test.describe("settings", () => {
  const rpo = (page: Page) => page.getByLabel("Lo máximo que se puede perder", { exact: true });

  test("what goes and what it takes", async ({ page }) => {
    await openBackup(page, "?backup=several");
    await page.getByRole("switch", { name: "Fotos de productos y logos" }).click();
    await shot(page, "backup-space");
  });

  // RF-CF-34.
  test("incremental copies", async ({ page }) => {
    await openBackup(page);
    await page.getByRole("radio", { name: /Incremental/ }).click();
    await page.getByLabel("Cada cuántos días se hace una copia completa").scrollIntoViewIfNeeded();
    await shot(page, "backup-incremental");
  });

  // RF-CF-34.
  test("back to the recommended ones", async ({ page }) => {
    await openBackup(page);
    await rpo(page).fill("4");
    await page.getByRole("button", { name: "Volver a los valores recomendados" }).click();
    await shot(page, "backup-recommended");
  });

  test("out of range", async ({ page }) => {
    await openBackup(page);
    await rpo(page).fill("12");
    await shot(page, "backup-settings-invalid");
  });

  test("the rest of them", async ({ page }) => {
    await openBackup(page);
    await page.getByText("Más ajustes", { exact: false }).click();
    await page.getByLabel("Años que se guarda cada copia anual", { exact: true }).scrollIntoViewIfNeeded();
    await shot(page, "backup-settings-more");
  });
});
