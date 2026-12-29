// CU-25 RF-SC-07 RF-SC-08 RF-SC-09 RF-SC-13 RF-SC-17 RF-SC-34 (ADR-0060 §1, §4): charging without internet, on a computer with the
// function on: what was charged reaches the server once, whatever happens in between.
import { expect, test, type Page } from "@playwright/test";
import { e2eConfirmedToken, e2eToken } from "./e2eSession";
import { chooseOffline } from "./offlineChoice";
import { offlineComputer, type OfflineComputer } from "./offlineComputer";

test.slow();

const { kept, readyToCut, charges, sold } = offlineComputer;
let computer: OfflineComputer;
let page: Page;
let before: string[];

test.beforeEach(async ({ browser }) => {
  computer = await offlineComputer.open(browser);
  ({ page } = computer);
});
test.afterEach(() => computer.close());

// Asks the server something, as any screen does: from its answer on, what waits goes.
const isBack = async (tab: Page): Promise<void> => {
  await computer.context.setOffline(false);
  await tab.evaluate(() => dispatchEvent(new Event("online")));
};
const opens = async (token?: string): Promise<void> => {
  await readyToCut(computer, token);
  before = await sold(page);
};
const newOnes = async (tab: Page): Promise<number> =>
  (await sold(tab)).filter((id) => !before.includes(id)).length;
const allSent = async (tab: Page, count: number): Promise<void> => {
  await expect.poll(() => kept(tab, "entries"), { timeout: 30_000 }).toBe(0);
  expect(await newOnes(tab)).toBe(count);
};

test("RF-SC-07 RF-SC-09 RF-SC-13: en un corte se cobra, se recarga y se sigue; al volver sale todo, una vez cada venta", async () => {
  await opens();
  await computer.context.setOffline(true);
  await charges(page);
  await charges(page);
  await page.reload();
  await charges(page);
  expect(await kept(page, "entries")).toBe(3);
  await expect(page.getByText(/^No se pudo guardar/)).toHaveCount(0);
  await isBack(page);
  await allSent(page, 3);
});

test("RF-SC-13: la respuesta que se pierde no la repite, y nunca sale además por el cobro de siempre", async () => {
  await opens();
  const asked: string[] = [];
  page.on(
    "request",
    (request) => void (request.method() === "POST" && asked.push(new URL(request.url()).pathname)),
  );
  let losses = 0;
  await computer.context.route("**/api/offline/send", async (route) => {
    if (losses > 0) return route.continue();
    losses += 1;
    await route.fetch();
    await route.abort();
  });
  await charges(page);
  await expect.poll(() => losses, { timeout: 15_000 }).toBe(1);
  await isBack(page);
  await allSent(page, 1);
  expect(asked).not.toContain("/api/sell/charge");
});

test("RF-SC-08: «Deshacer» en un corte devuelve la venta a la pantalla y no llega ninguna", async () => {
  await opens();
  await computer.context.setOffline(true);
  await charges(page);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByRole("button", { name: /^Cobrar \$/ })).toBeEnabled();
  await isBack(page);
  await allSent(page, 0);
});

test("RF-SC-09 RF-SC-34: cerrado justo después de «Cobrado», sale al otro ingreso de la misma persona", async () => {
  // Both sign-ins are only of this test: once everything of the first one went, its key is closed for good.
  await opens(e2eConfirmedToken);
  await computer.context.setOffline(true);
  await charges(page);
  await page.close();
  await computer.context.setOffline(false);
  page = computer.page = await computer.context.newPage();
  await readyToCut(computer, e2eToken);
  await allSent(page, 1);
});

test("RF-SC-13: dos pestañas mandan lo suyo sin repetir ni perder", async () => {
  await opens();
  const other = await computer.context.newPage();
  await readyToCut({ ...computer, page: other });
  await computer.context.setOffline(true);
  await Promise.all([charges(page), charges(other)]);
  await isBack(page);
  await isBack(other);
  await allSent(page, 2);
});

test("RF-SC-13 RF-SC-17: con el servidor contestando 502 se cobra igual, y al volver sale sola, sin tocar nada", async () => {
  await opens();
  await computer.context.route("**/api/**", (route) => route.fulfill({ status: 502, body: "Bad Gateway" }));
  await page.reload();
  await charges(page);
  // Its «Deshacer» is over and the server still fails: it stays.
  await expect(page.getByRole("button", { name: "Deshacer" })).toHaveCount(0, { timeout: 15_000 });
  expect(await kept(page, "entries")).toBe(1);
  await computer.context.unroute("**/api/**");
  // The event channel that opens again is what tells (ADR-0030 §1): its longest wait is a minute.
  await expect.poll(() => kept(page, "entries"), { timeout: 70_000 }).toBe(0);
  expect(await newOnes(page)).toBe(1);
});

test("RF-SC-03 RF-SC-13: apagar la función con una guardada: esa sale una vez, y la siguiente se cobra como siempre", async () => {
  await opens();
  const charged = page.waitForRequest((request) => request.url().endsWith("/api/sell/charge"), {
    timeout: 60_000,
  });
  await computer.context.setOffline(true);
  await charges(page);
  // From another of their computers.
  await chooseOffline(false);
  await isBack(page);
  await allSent(page, 1);
  await charges(page);
  await (await charged).response();
  expect(await kept(page, "entries")).toBe(0);
  expect(await newOnes(page)).toBe(2);
});

test("V-2 RF-SC-17: un envío que nunca contesta vuelve a salir con el próximo pedido de cualquier pantalla", async () => {
  await opens();
  let isHung = false;
  await computer.context.route("**/api/offline/send", async (route) => {
    if (isHung) return route.continue();
    isHung = true;
  });
  await charges(page);
  await expect.poll(() => isHung, { timeout: 15_000 }).toBe(true);
  // Past the longest a send is waited for.
  await page.waitForTimeout(16_000);
  expect(await kept(page, "entries")).toBe(1);
  await page.getByRole("button", { name: "Ventas del día y caja" }).click();
  await allSent(page, 1);
});
