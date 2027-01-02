// CU-04 RF-LP-02 RF-LP-20 RF-LP-21, ADR-0067 §5 §7: a list with a column nobody knew waits, and «Sacar de la lista» takes it away; and one of a format nobody
// knows is learnt by the AI (here a scripted one), asks what decides its prices and is imported.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { read, utils, write } from "xlsx";
import { answerSheet, importErpa, sendSheet } from "./listSheets";
import { signedIn } from "./signedIn";

const sample = "docs/analisis/muestras/Lista ERPA.xlsx";
const mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// ERPA's sample with one column more; each call, another file.
const withNewColumn = (): Buffer => {
  const book = read(readFileSync(sample));
  const sheet = book.Sheets["Principal"];
  if (!sheet) throw new Error("The sample has no list.");
  utils.sheet_add_aoa(sheet, [["Medida nueva"], [crypto.randomUUID()]], { origin: "N1" });
  return write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
};

test("RF-LP-20: una lista con una columna nueva espera y lo dice; «Sacar de la lista» la saca", async ({
  page,
}) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  await importErpa(page, sample);
  await page.getByText("Importaciones anteriores").waitFor();
  const answer = await sendSheet(page, { name: "erpa con medida.xlsx", mimeType, buffer: withNewColumn() });
  expect(answer.kind).toBe("received");
  await expect(page.getByRole("heading", { name: "Sin terminar" })).toBeVisible();
  await expect(page.getByText("¿Alguna de estas columnas cambia lo que pagamos?")).toBeVisible();
  const left = page.waitForResponse((response) => response.url().endsWith("/api/lists/discard"));
  await page
    .getByText("¿Alguna de estas columnas cambia lo que pagamos?")
    .locator("xpath=following-sibling::button[1]")
    .click();
  expect((await left).status(), await (await left).text()).toBe(200);
  await expect(page.getByText("¿Alguna de estas columnas cambia lo que pagamos?")).toHaveCount(0);
});

test("RF-LP-02 RF-LP-21: una planilla que nadie conoce: la IA la aprende, se contesta lo que decide los precios y queda importada", async ({
  page,
}) => {
  const word = `Sanitarios ${crypto.randomUUID().slice(0, 6)}`;
  const rows = Array.from(
    { length: 12 },
    (_, at) => `S${at};Caño ${at} mm;${130 + at * 13},50;${100 + at * 10},25`,
  );
  const buffer = Buffer.from(
    [`${word} - lista mayorista`, "Código;Detalle;Lista;Gremio", ...rows].join("\n"),
  );
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  const answer = await sendSheet(page, { name: `${word}.csv`, mimeType: "text/csv", buffer });
  if (answer.kind !== "received") throw new Error(`It was ${answer.kind}.`);
  await expect(
    page
      .getByText("La estamos procesando.")
      .or(page.getByText("¿Qué precio nos cobra el proveedor?"))
      .first(),
  ).toBeVisible();
  const asked = await answerSheet(page, answer.path.sheetId, {
    ...{ "precio nos cobra": "Gremio", "De qué proveedor": word, "Cuánto cuesta": "«Gremio»" },
    ...{ "incluyen IVA": "sin IVA", "Alguna de estas columnas": "No, ninguna" },
  });
  expect(asked.filter((ask) => ask.includes("Cuánto cuesta"))).toHaveLength(3);
  await page.reload();
  await expect(page.getByRole("button", { name: `Descargar ${word}.csv` })).toBeVisible();
  await expect(page.getByText(/^Coinciden \d+ celdas de datos$/).first()).toBeVisible();
});
