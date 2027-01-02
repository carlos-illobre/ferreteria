// CU-13 RF-CO-02 RF-GE-07 RF-GE-09, ADR-0034 §9: the delivery note read in sight, from the photo to the stock, with the AI invented and
// going on piece by piece as the test says (aiPace.ts), on the computer and on the phone: its lines come one by one, locked, and nothing
// over them moves; cut halfway it is not confirmed until the person says so; «Reintentar», another photo and «Dejar de leer». On the
// installation without the invented reader, as notebookLive.spec.ts.
import { expect, test } from "@playwright/test";
import { useAiKey } from "./aiKey";
import { letAiWrite } from "./aiPace";
import {
  breaker,
  confirmIt,
  cut,
  line,
  locked,
  openWith,
  screws,
  seesItRead,
  tape,
  topOf,
  upload,
} from "./deliveryNoteSteps";
import { e2ePreproductionPort } from "./e2eSession";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

test("RF-CO-02: en la compu, los renglones aparecen de a uno, con su producto, y nada se corre de lugar", async ({
  page,
}) => {
  await openWith(page, "clave-paso");
  await upload(page);
  await expect(confirmIt(page)).toHaveCount(0);
  await seesItRead(page, "Confirmar y sumar al stock");
  await expect(page.getByText("A 0001-00005678")).toBeVisible();
});

test("RF-GE-09: cortado, no se confirma hasta que la persona lo dice, y se completa a mano", async ({
  page,
}) => {
  await openWith(page, "clave-cortada");
  await upload(page);
  await expect(page.getByText(cut)).toBeVisible();
  await expect(line(page, tape)).toBeVisible();
  await expect(line(page, breaker)).toHaveCount(0);
  await expect(page.getByText("No se llegó a leer")).toBeVisible();
  await expect(confirmIt(page)).toHaveAttribute("aria-disabled", "true");
  await page.getByRole("button", { name: "Dejar lo leído" }).click();
  await expect(
    page.getByText("Quedaron 2 renglones de un remito cortado: sumá los que falten"),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Buscá un producto que llegó" })).toBeVisible();
  await expect(confirmIt(page)).not.toHaveAttribute("aria-disabled");
});

test("RF-GE-09: cortado, otra foto del mismo remito lo completa sin pisar lo corregido", async ({ page }) => {
  await openWith(page, "clave-cortada");
  await upload(page);
  await expect(page.getByText(cut)).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: screws });
  await row.getByRole("button", { name: "Más" }).click();
  await expect(row.locator("input")).toHaveValue("3");
  await page.getByRole("button", { name: "Sacar otra" }).click();
  await page.getByRole("button", { name: "Volver a lo leído" }).click();
  await expect(page.getByText(cut)).toBeVisible();
  await page.getByRole("button", { name: "Sacar otra" }).click();
  await expect(page.getByText("Ya hay 2 renglones: otra foto del mismo remito los completa.")).toBeVisible();
  await useAiKey(page, { key: "clave-rapida" });
  await upload(page);
  await expect(page.getByText("Se leyeron 3 renglones · revisalos")).toBeVisible();
  await expect(row).toHaveCount(1);
  await expect(row.locator("input")).toHaveValue("3");
  await expect(line(page, breaker)).toHaveCount(1);
});

test("RF-GE-09: «Dejar de leer» deja lo leído, y «Reintentar» sigue con la misma lectura", async ({
  page,
}) => {
  await openWith(page, "clave-paso");
  let asked = 0;
  page.on("request", (request) => void (asked += Number(request.url().endsWith("/api/receive/read"))));
  await upload(page);
  await expect(page.getByText("Mirando el remito…").last()).toBeVisible();
  await letAiWrite();
  await expect(page.getByText("Leyendo… 1 renglón", { exact: true })).toBeVisible();
  const top = await topOf(line(page, screws));
  await page.getByRole("button", { name: "Dejar de leer" }).click();
  await expect(page.getByText(cut)).toBeVisible();
  await expect(locked(page)).toHaveCount(0);
  expect(Math.abs((await topOf(line(page, screws))) - top)).toBeLessThanOrEqual(1);
  // The cursor stays by the row.
  await expect(page.locator(":focus")).toContainText("La lectura se cortó con 1 renglón.");
  await page.getByRole("button", { name: "Reintentar" }).click();
  await letAiWrite(3);
  await expect(page.getByText("Se leyeron 3 renglones · revisalos")).toBeVisible();
  expect(asked).toBe(1);
});

test("RF-GE-07: al salir mientras se lee, la lectura se descarta sola", async ({ page }) => {
  await openWith(page, "clave-paso");
  await upload(page);
  await expect(page.getByText("Mirando el remito…").last()).toBeVisible();
  const discarded = page.waitForRequest((request) => request.url().endsWith("/api/reading/discard"));
  await page.getByRole("button", { name: "Ventas del día y caja" }).first().click();
  await expect(page.getByText("Mirando el remito…")).toHaveCount(0);
  await letAiWrite(4);
  await discarded;
});

test("RF-CO-02: confirmado entra una sola vez al stock", async ({ page }) => {
  await openWith(page, "clave-cortada");
  await upload(page);
  await expect(page.getByText(cut)).toBeVisible();
  await useAiKey(page, { key: "clave-rapida" });
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Se leyeron 3 renglones · revisalos")).toBeVisible();
  const saves: unknown[] = [];
  page.on(
    "request",
    (one) => void (one.url().endsWith("/api/receive/save") && saves.push(one.postDataJSON())),
  );
  const saved = page.waitForResponse((answer) => answer.url().endsWith("/api/receive/save") && answer.ok());
  await confirmIt(page).click();
  await saved;
  expect(saves).toHaveLength(1);
  expect(saves[0]).toMatchObject({ lines: [{ quantity: 2 }, { quantity: 10 }, { quantity: 1 }] });
});
