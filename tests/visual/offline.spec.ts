// CU-25 (ADR-0060 §10): selling without internet, as it was approved: the band in each moment, the list, what is off and «Salir».
// Against the build that has it (VITE_OFFLINE), with a server that answers or not (offlineServer.ts).
import { expect, test } from "@playwright/test";
import { recorded } from "./offlineServer";
import { offlineSteps } from "./offlineSteps";
import { offlinePort } from "./publicDemoPort";
import { shot } from "./shot";

test.use({ baseURL: `http://localhost:${offlinePort}` });

const today = "2026-12-11T13:00:00.000Z";
const yesterday = "2026-12-10T21:00:00.000Z";
const modes = ["light", "dark"] as const;
const { openSell, inCut, withOneKept, plantDamaged, leave } = offlineSteps;

for (const mode of modes) {
  test(`RF-SC-07: a cut, ${mode}`, async ({ page }) => {
    await inCut(page, mode);
    await shot(page, "offline-cut");
  });

  test(`RF-SC-12: the list, ${mode}`, async ({ page }) => {
    await withOneKept(page, mode);
    await shot(page, "offline-kept");
    await page.getByRole("button", { name: "1 venta guardada" }).click();
    await page.getByText("¿Vas a apagar la compu?").waitFor();
    await shot(page, "offline-list");
  });

  test(`RF-SC-14: back, ${mode}`, async ({ page }) => {
    const server = await withOneKept(page, mode);
    server.answers = [null];
    await server.cut(false);
    await page.getByText("Mandando 1 de 1 venta…").waitFor();
    await shot(page, "offline-sending");
  });

  test(`RF-SC-23: «Salir» with one kept, ${mode}`, async ({ page }) => {
    await withOneKept(page, mode);
    await leave(page);
    await page.getByText("Hay 1 venta sin mandar").waitFor();
    await shot(page, "offline-leaving");
  });
}

test("RF-SC-14: what happened with them", async ({ page }) => {
  const server = await withOneKept(page);
  server.answers = [recorded(95_000, today)];
  await server.cut(false);
  await page.getByText("Se guardó 1 venta por $ 95.000.").waitFor();
  await shot(page, "offline-told");
});

test("RF-SC-14: one for review", async ({ page }) => {
  const server = await withOneKept(page);
  server.answers = [{ result: "review", answer: { doneAt: today, reasons: ["no_permission"] } }];
  await server.cut(false);
  await page.getByText("1 venta quedó para revisar.").waitFor();
  await shot(page, "offline-review");
});

test("RF-SC-34: yesterday's", async ({ page }) => {
  const server = await withOneKept(page);
  server.answers = [recorded(95_000, yesterday)];
  await server.cut(false);
  await page.getByRole("button", { name: "Ver cuál" }).waitFor();
  await shot(page, "offline-yesterday");
});

test("RF-SC-01: what needs internet", async ({ page }) => {
  await inCut(page);
  await page.locator('[data-shortcut="sell.payment"]').click();
  await expect(page.getByRole("radio", { name: /Cuenta corriente/ })).toBeDisabled();
  await shot(page, "offline-payment");
});

test("RF-SC-35: scanning, without the phone", async ({ page }) => {
  await inCut(page);
  await page.getByRole("button", { name: "Escanear" }).click();
  await page.getByRole("button", { name: "Buscar por nombre" }).waitFor();
  await shot(page, "offline-scan");
  await page.getByRole("button", { name: "Buscar por nombre" }).click();
  await expect(page.getByPlaceholder(/^Buscá un producto/)).toBeFocused();
});

for (const mode of modes)
  test(`RF-SC-36: one nobody can read, ${mode}`, async ({ page }) => {
    await openSell(page, mode);
    await plantDamaged(page);
    await page.reload();
    await page.getByRole("button", { name: "Ver qué pasó" }).click();
    await page.getByRole("button", { name: "Sacarla" }).waitFor();
    await shot(page, "offline-unreadable");
    await page.getByRole("button", { name: "Sacarla" }).click();
    await page.getByText("Queda en Actividad quién la sacó.").waitFor();
    await shot(page, "offline-discard");
    await page.getByRole("button", { name: "Dejarla" }).click();
    await page.keyboard.press("Escape");
    await leave(page);
    await page.getByRole("button", { name: "Ver qué hacer" }).waitFor();
    await shot(page, "offline-leaving-unreadable");
  });

test("RF-SC-25: one of an account taken away", async ({ page }) => {
  const server = await withOneKept(page);
  server.answers = [{ result: "notNow", reason: "closedAccount" }];
  await server.cut(false);
  await page.getByText("1 venta es de una cuenta quitada.").waitFor();
  await page.getByRole("button", { name: "Ver qué pasó" }).click();
  await page.getByRole("button", { name: "Sacarla" }).waitFor();
  await shot(page, "offline-closed-account");
});
