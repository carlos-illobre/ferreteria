// CU-04 RF-LP-02 RF-LP-20 RF-LP-21, ADR-0067 §5 §7: a list with a column nobody knew waits, and «Quitar» takes it away; and one of a format nobody
// knows is learnt by the AI (here a scripted one), asks what decides its prices and is imported.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { read, utils, write } from "xlsx";
import { answerOnScreen, importErpa, sendSheet } from "./listSheets";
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

test("RF-LP-20: una lista con una columna nueva espera y lo dice; «Quitar» la saca", async ({ page }) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  await importErpa(page, sample);
  await page.getByText("Importaciones anteriores").waitFor();
  const answer = await sendSheet(page, { name: "erpa con medida.xlsx", mimeType, buffer: withNewColumn() });
  expect(answer.kind).toBe("received");
  // Who uploaded it is taken to its question.
  await expect(
    page.getByRole("heading", { name: "¿Alguna de estas columnas cambia lo que pagamos?" }),
  ).toBeVisible();
  await page.goto("/lists");
  await expect(page.getByRole("heading", { name: "Sin terminar" })).toBeVisible();
  await page
    .getByRole("button", { name: /^Contestar sobre/ })
    .first()
    .click();
  const left = page.waitForResponse((response) => response.url().endsWith("/api/lists/discard"));
  await page.getByRole("button", { name: "Quitar", exact: true }).click();
  expect((await left).status()).toBe(200);
  await expect(page).toHaveURL(/\/lists$/);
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
  await expect(page.getByRole("heading", { name: "Recibida, la estamos procesando" })).toBeVisible();
  // It went on by itself: «Sin terminar» says that it asks something.
  await page
    .getByRole("button", { name: /^Contestar sobre/ })
    .first()
    .click();
  // Planillas stays in sight until the sheet's screen is loaded.
  await expect(page.getByText("Importaciones anteriores")).toHaveCount(0);
  const asked = await answerOnScreen(page, {
    ...{ "precio nos cobra": "Gremio", "De qué proveedor": word, "Cuánto cuesta": "«Gremio»" },
    ...{ "incluyen IVA": "sin IVA", "Alguna de estas columnas": "No, ninguna" },
    ...{ "estos textos": "ya están calculados así" },
  });
  expect(asked.filter((ask) => ask.includes("Cuánto cuesta"))).toHaveLength(3);
  await expect(page.getByText("Lista importada")).toBeVisible();
  await expect(page.getByText(/^Coinciden \d+ celdas de datos\.$/)).toBeVisible();
  await page.goto("/lists");
  await expect(page.getByRole("button", { name: `Descargar ${word}.csv` })).toBeVisible();

  // RF-LP-06: its VAT was answered wrong.
  await page.getByRole("button", { name: `Cambiar el IVA de ${word}` }).click();
  const ask = page.getByRole("dialog");
  await ask.getByRole("radio", { name: "Con IVA" }).click();
  await ask.getByRole("button", { name: "Cambiar" }).click();
  await expect(page.getByText(`Los precios de ${word} incluyen IVA`)).toBeVisible();

  // RF-LP-23 RF-LP-24: its row in a product's detail, the sheet at that row, and «Está mal».
  await page.goto("/catalog");
  await page.getByPlaceholder("Buscá por nombre, marca o código").fill("Caño 3 mm");
  await page.getByText("Caño 3 mm").first().click();
  const side = page.getByRole("complementary");
  await side.getByText(`En la planilla de ${word}`).click();
  await expect(side.getByText("fila 6")).toBeVisible();
  await expect(side.getByText("El precio que usamos")).toBeVisible();
  await side.getByRole("button", { name: "Está mal" }).click();
  await expect(side.getByRole("textbox")).toBeInViewport({ ratio: 1 });
  await expect(side.getByRole("button", { name: "Avisar que está mal" })).toBeInViewport({ ratio: 1 });
  await side.getByRole("textbox").fill("En la factura vino otro");
  await side.getByRole("button", { name: "Avisar que está mal" }).click();
  await expect(side.getByText(/«En la factura vino otro»/)).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Caño 3 mm" }).getByText("Precio en duda"),
  ).toBeVisible();
  await side.getByRole("button", { name: "El precio está bien" }).click();
  await expect(page.getByText("Precio en duda")).toHaveCount(0);
  await side.getByRole("button", { name: "Ver en la planilla" }).click();
  await expect(page.getByRole("grid").locator('[aria-rowindex="6"]')).toBeInViewport();

  // The next month it asks nothing. It is the newest one in Historial from here on, and it has prices that changed.
  const dearer = buffer.toString().replace(/;(\d+),25$/gm, (_, price: string) => `;${Number(price) + 9},25`);
  await page.goto("/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  const file = { name: `${word} enero.csv`, mimeType: "text/csv", buffer: Buffer.from(dearer) };
  expect((await sendSheet(page, file)).kind).toBe("imported");
  await page.goto("/price-history");
  await expect(page.getByPlaceholder("Buscá un producto")).toBeVisible();
});
