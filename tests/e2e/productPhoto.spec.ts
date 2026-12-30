// RF-IN-11 (ADR-0026, ADR-0043 §3): a product's photo taken with the camera, or picked from the computer, is saved on the
// server under the site's Content-Security-Policy, whatever the browser puts into the picture and however large it is.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { fakeBarcodeCamera } from "./fakeBarcodeCamera";
import { signedIn } from "./signedIn";

// The browser changes a few pixels of every picture a page takes out of a canvas, as Brave does against tracking.
const noisyCanvas = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const { convertToBlob } = OffscreenCanvas.prototype;
    OffscreenCanvas.prototype.convertToBlob = function (options) {
      const context = this.getContext("2d") as OffscreenCanvasRenderingContext2D;
      const image = context.getImageData(0, 0, this.width, this.height);
      for (let at = 0; at < image.data.length; at += 97) image.data[at] = (image.data[at] ?? 0) ^ 1;
      context.putImageData(image, 0, 0);
      return convertToBlob.call(this, options);
    };
  });

const failure = "No se pudo guardar la foto";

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

const openCamera = async (page: Page): Promise<Locator> => {
  await signedIn(page, "/catalog");
  await page
    .getByRole("button", { name: /^Sacarle una foto a/ })
    .first()
    .click();
  return page.getByRole("dialog", { name: "Sacarle una foto" });
};

const savedAfter = async (page: Page, act: () => Promise<void>): Promise<void> => {
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/catalog/savePhoto"));
  await act();
  expect((await saved).status()).toBe(200);
  await expect(page.getByText(failure)).toBeHidden();
};

// A picture of noise, the hardest to shrink, made in the page.
const pictureOf = async (page: Page, width: number, height: number): Promise<Buffer> => {
  const url = await page.evaluate(
    async ([w = 0, h = 0]) => {
      const canvas = new OffscreenCanvas(w, h);
      const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
      const image = context.createImageData(w, h);
      for (let at = 0; at < image.data.length; at += 1)
        image.data[at] = at % 4 === 3 ? 255 : Math.random() * 256;
      context.putImageData(image, 0, 0);
      const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.95 });
      const reader = new FileReader();
      const read = new Promise((done) => reader.addEventListener("load", done));
      reader.readAsDataURL(blob);
      await read;
      return reader.result as string;
    },
    [width, height],
  );
  return Buffer.from(url.replace(/^.*,/, ""), "base64");
};

test("RF-IN-11: la foto sacada con la cámara se guarda", async ({ page }) => {
  const camera = await openCamera(page);
  await expect(async () => {
    await camera.getByRole("button", { name: "Sacar la foto" }).click();
    await expect(camera.getByRole("button", { name: "Sacarla de nuevo" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await savedAfter(page, () => camera.getByRole("button", { name: "Usar esta foto" }).click());
});

test("RF-IN-11 ADR-0026 §1: una foto enorme, con el ruido que un navegador agrega contra el rastreo, se guarda", async ({
  page,
}) => {
  const buffer = await pictureOf(page, 4000, 3000);
  await noisyCanvas(page);
  const camera = await openCamera(page);
  await savedAfter(page, () =>
    camera.locator("input[type=file]").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer }),
  );
});

test("RF-IN-11: una foto que el navegador no sabe abrir lo dice", async ({ page }) => {
  const camera = await openCamera(page);
  const buffer = Buffer.from("....ftypheic");
  await camera
    .locator("input[type=file]")
    .setInputFiles({ name: "foto.heic", mimeType: "image/heic", buffer });
  await expect(page.getByText("Esa foto no se puede abrir acá. Probá con una JPG o PNG.")).toBeVisible();
});

test("RF-IN-11 RNF-08: una foto se borra, «Deshacer» la devuelve, y borrada no queda en el servidor", async ({
  page,
}) => {
  const buffer = await pictureOf(page, 300, 300);
  const camera = await openCamera(page);
  await savedAfter(page, () =>
    camera.locator("input[type=file]").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer }),
  );
  const undone = page.getByText(/^Se guardó la foto de «(.+)»$/);
  const product = /«(.+)»/.exec((await undone.textContent()) ?? "")?.[1] ?? "";
  await page.reload();
  const thumb = page.getByRole("button", { name: `Foto de ${product}: tocá para verla grande` });
  const remove = async (): Promise<string> => {
    await thumb.click();
    const viewer = page.getByRole("dialog", { name: "La foto" });
    const url = (await viewer.getByRole("img", { name: `Foto de ${product}` }).getAttribute("src")) ?? "";
    await savedAfter(page, () => viewer.getByRole("button", { name: "Borrar la foto" }).click());
    await expect(page.getByRole("button", { name: `Sacarle una foto a ${product}` })).toBeVisible();
    return url;
  };
  await remove();
  await savedAfter(page, () => page.getByRole("button", { name: "Deshacer" }).last().click());
  await page.reload();
  const url = await remove();
  expect((await page.request.get(url)).status()).toBe(404);
});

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
    await done;
  };
  await take();
  const back = removed();
  await page.getByRole("button", { name: "Deshacer" }).last().click();
  await back;
  await take();
  await page.getByRole("button", { name: "Escanear" }).first().click();
  await page.evaluate((read) => (globalThis.e2eCode = read), code);
  await expect(page.getByText("No conocemos el código")).toBeVisible();
});
