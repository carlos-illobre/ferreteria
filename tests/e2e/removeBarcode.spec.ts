// RF-VE-10: a barcode is taken off its product on the computer, asked first and with «Deshacer»; read after that, it is
// nobody's.
import { expect, test, type Page } from "@playwright/test";
import { byComputer } from "./byComputer";
import { fakeBarcodeCamera } from "./fakeBarcodeCamera";
import { signedIn } from "./signedIn";

interface Row {
  name: string;
  barcodes: string[];
}

const catalogRows = async (page: Page): Promise<Row[]> =>
  ((await (await page.request.get("/api/catalog/changes?since=0")).json()) as { rows: Row[] }).rows;

// A product with one code, of the list, that no other test reads.
const codeOf = (rows: Row[]): { code: string; name: string } => {
  const [row] = rows
    .filter(({ barcodes, name }) => barcodes.length === 1 && !name.includes("Cemento"))
    .slice(-1);
  return { code: row?.barcodes[0] ?? "", name: row?.name ?? "" };
};

test("RF-VE-10: un código se quita con «Deshacer», y escanearlo después dice que no es de ningún producto", async ({
  page,
}) => {
  await fakeBarcodeCamera(page.context());
  await signedIn(page, "/catalog");
  const removed = (): Promise<unknown> =>
    page.waitForResponse(
      (response) => response.url().endsWith("/api/catalog/removeBarcode") && response.ok(),
    );
  const { code, name } = codeOf(await catalogRows(page));
  await page
    .getByPlaceholder(/^Buscá/)
    .first()
    .fill(name);
  const open = page.getByRole("row").filter({ hasText: name }).getByRole("button", { name: "Ver el código" });
  const take = async (): Promise<void> => {
    await open.click();
    const done = removed();
    await page
      .getByRole("dialog", { name: "Escanear" })
      .getByRole("button", { name: "Quitar el código" })
      .click();
    await page
      .getByRole("dialog", { name: "¿Quitar el código?" })
      .getByRole("button", { name: "Quitar el código" })
      .click();
    await done;
  };
  await take();
  const back = removed();
  await page.getByRole("button", { name: "Deshacer" }).last().click();
  await back;
  await take();
  await page.getByRole("button", { name: "Escanear" }).first().click();
  await byComputer(page);
  await page.evaluate((read) => (globalThis.e2eCode = read), code);
  await expect(page.getByText("No conocemos el código")).toBeVisible();
});
