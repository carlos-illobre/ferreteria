// CU-20 «Copias de seguridad», the part of Administración (/admin, P-16): the approved look of its card, of the whole
// part at the side (a page on the phone), of its question and of its states. The mock backend takes the state from
// ?backup=<scenario>; back from Google, the server sends ?drive=<result>.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const TITLE = "Copias de seguridad";

// The card, in sight (on the phone it comes after the parameters).
const openBackup = async (page: Page, query = "", mode: Mode = "light"): Promise<void> => {
  await open(page, `/admin${query}`, { mode, ready: TITLE });
  await page.getByRole("heading", { name: TITLE }).scrollIntoViewIfNeeded();
};

// The whole part: at the side on the computer, a page on the phone (it slides in before it is still).
const openAll = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Ver todo" }).click();
  await expect(page.getByRole("dialog", { name: TITLE })).toBeInViewport({ ratio: isPhone() ? 1 : 0.5 });
};

const section = (page: Page, name: string): Promise<void> =>
  page.getByRole("dialog", { name: TITLE }).getByRole("heading", { name }).scrollIntoViewIfNeeded();

for (const mode of ["light", "dark"] as const) {
  test(`card, ${mode}`, async ({ page }) => {
    await openBackup(page, "", mode);
    await shot(page, "backup-card");
  });
}

// RF-CF-12 RF-CF-13: the notices on top, then the state; further down what is kept, the operations and the settings.
test("everything", async ({ page }) => {
  await openBackup(page);
  await openAll(page);
  await shot(page, "backup-all");
  await section(page, "Últimas operaciones");
  await shot(page, "backup-all-runs");
});

// CU-20: without the environment on the server, no button; without Drive, «Conectar Google Drive».
const states = [
  ["?backup=unconfigured", "backup-unconfigured"],
  ["?backup=disconnected", "backup-disconnected"],
  ["?backup=running", "backup-running"],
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

// RF-CF-23: preproduction makes no copies: no button but «Ver todo», with its notices and why there are none.
test("an environment without copies", async ({ page }) => {
  await openBackup(page, "?ambiente=preproduccion&backup=noCopies");
  await shot(page, "backup-no-copies");
  await openAll(page);
  await shot(page, "backup-no-copies-all");
});

// RF-CF-12: each reason in plain words.
test("failed, the operations", async ({ page }) => {
  await openBackup(page, "?backup=failed");
  await openAll(page);
  await section(page, "Últimas operaciones");
  await shot(page, "backup-failed-runs");
});

test("a copy already running", async ({ page }) => {
  await openBackup(page, "?backup=busy");
  await page.getByRole("button", { name: "Hacer una copia ahora" }).click();
  await page.getByText("Ya se está haciendo una copia.").waitFor();
  await shot(page, "backup-busy");
});

test("disconnect asks first", async ({ page }) => {
  await openBackup(page);
  await openAll(page);
  await page.getByRole("button", { name: "Desconectar" }).click();
  await page.getByRole("dialog", { name: "Desconectar Google Drive" }).waitFor();
  await shot(page, "backup-disconnect");
});

// RF-CF-04 ADR-0048 §8: a changed setting stands out; one out of its range says it.
test.describe("settings", () => {
  test.beforeEach(async ({ page }) => {
    await openBackup(page);
    await openAll(page);
    await section(page, "Ajustes");
  });

  test("changed", async ({ page }) => {
    await page.getByLabel("Cada cuántas horas se hace una copia", { exact: true }).fill("4");
    await shot(page, "backup-settings-changed");
  });

  test("out of range", async ({ page }) => {
    await page.getByLabel("Cada cuántas horas se hace una copia", { exact: true }).fill("12");
    await shot(page, "backup-settings-invalid");
  });
});
