// CU-25 RF-SC-12 RF-SC-14 RF-SC-20 RF-SC-23 RF-SC-24 RF-SC-34 RF-SC-36: a whole cut as the person sees it, with the closing and the
// day after, on a computer with the function on.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { e2eCutLeaverToken, e2eProcessesViewToken, e2eToken } from "./e2eSession";
import { chooseOffline } from "./offlineChoice";
import { offlineComputer, type OfflineComputer } from "./offlineComputer";
import { signedIn } from "./signedIn";

test.slow();

const { kept, readyToCut, charges } = offlineComputer;
let computer: OfflineComputer;
let page: Page;

test.beforeEach(async ({ browser }) => {
  computer = await offlineComputer.open(browser);
  ({ page } = computer);
});
test.afterEach(() => computer.close());

// Closed, it stays on the page, hidden from everybody.
const band = (text: string | RegExp): Locator => page.getByRole("status").filter({ hasText: text });
const cut = async (): Promise<void> => {
  await computer.context.setOffline(true);
  await expect(page.getByText("Sin internet: seguí vendiendo.")).toBeVisible();
};
const back = async (): Promise<void> => {
  await computer.context.setOffline(false);
  await page.evaluate(() => dispatchEvent(new Event("online")));
};
const leave = async (): Promise<void> => {
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
};

test("CU-25: un corte entero: se vende, se ve lo guardado, vuelve y dice cuánto se guardó, una vez", async () => {
  await readyToCut(computer);
  await cut();
  await charges(page);
  await charges(page);
  await page.getByRole("button", { name: "2 ventas guardadas" }).click();
  const list = page.getByRole("dialog", { name: "Guardadas en esta compu" });
  await expect(list.getByText(/^Venta de las/)).toHaveCount(2);
  await list.getByRole("button", { name: "Cerrar" }).click();
  await expect(page.getByRole("button", { name: "Deshacer" })).toHaveCount(0, { timeout: 15_000 });
  await back();
  await expect(page.getByText(/Se guardaron 2 ventas por \$/)).toBeVisible({ timeout: 15_000 });
  expect(await kept(page, "entries")).toBe(0);
  await expect(band(/Se guardaron 2 ventas/)).toHaveCount(0, { timeout: 20_000 });
});

test("RF-SC-23 RF-SC-24 RF-SC-34: «Salir» en el corte avisa y se pueden quedar; en el ingreso se ve que hay algo; otra persona no ve qué; salen con quien las hizo", async () => {
  // This sign-in is only of this test: it ends.
  await readyToCut(computer, e2eCutLeaverToken);
  await cut();
  await charges(page);
  await leave();
  await expect(page.getByText("Hay 1 venta sin mandar")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Quedarme" }).click();
  await expect(page.getByRole("button", { name: "1 venta guardada" })).toBeVisible();
  await leave();
  await page.getByRole("dialog").getByRole("button", { name: "Salir" }).click();
  await expect(page.getByText("Sin internet. Para entrar, compartí los datos del celular")).toBeVisible({
    timeout: 15_000,
  });
  expect(await kept(page, "entries")).toBe(1);
  await computer.context.setOffline(false);
  await computer.context.clearCookies();
  await page.reload();
  await expect(page.getByText("Hay ventas sin mandar en esta compu.")).toBeVisible({ timeout: 15_000 });
  await signedIn(page, `${computer.site.origin}/processes`, e2eProcessesViewToken);
  await expect(page.getByText("Hay cosas sin mandar de otra persona.")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: /guardada/ })).toHaveCount(0);
  expect(await kept(page, "entries")).toBe(1);
  await signedIn(page, `${computer.site.origin}/sell`, e2eToken);
  await expect(page.getByText(/Se guardó 1 venta por \$/)).toBeVisible({ timeout: 15_000 });
  expect(await kept(page, "entries")).toBe(0);
});

test("RF-SC-36: una que no se puede leer se ve y se saca, y queda en Actividad", async () => {
  await readyToCut(computer);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const opening = indexedDB.open("ferrebress-queue");
        opening.onsuccess = () => {
          const writing = opening.result.transaction("entries", "readwrite");
          writing.objectStore("entries").put({ order: 900 });
          writing.oncomplete = () => {
            opening.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await page.getByRole("button", { name: "Ver qué pasó" }).click();
  await page.getByRole("button", { name: "Sacarla" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sacarla" }).last().click();
  await expect(band("1 venta no se puede leer.")).toHaveCount(0);
  expect(await kept(page, "entries")).toBe(0);
  await page.goto(`${computer.site.origin}/audit`);
  await expect(
    page.getByText("Sacó de la compu ventas guardadas que no se podían leer").first(),
  ).toBeVisible();
});

test("RF-SC-02 RF-SC-03: el interruptor de Configuración: apagado no guarda nada; prendido, vuelve", async () => {
  await readyToCut(computer);
  await page.goto(`${computer.site.origin}/settings`);
  const choice = page.getByRole("switch", { name: "Seguir vendiendo sin internet" });
  await expect(page.getByText(/^Lista en esta compu, con los datos de/)).toBeVisible({ timeout: 15_000 });
  await choice.click();
  await expect(page.getByText("Apagado: en un corte se vende en papel.")).toBeVisible();
  await expect.poll(() => kept(page, "copies")).toBe(0);
  await page.reload();
  await expect(choice).toHaveAttribute("aria-checked", "false");
  await choice.click();
  await expect.poll(() => kept(page, "copies"), { timeout: 15_000 }).toBe(1);
  await chooseOffline(true);
});
