// RF-GE-19 (RF-VE-05, RF-CO-02, RF-CO-04, RF-RE-03): every document photographed on the computer opens the same window, with
// the computer's camera on: the phone's photo, or a saved image, is read by its screen; and each photo asks for the permission of its own.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { byComputer } from "./byComputer";
import { apiVersion } from "../../src/shared/api-version";
import { e2eIssuerToken } from "./e2eSession";
import { askPhone, cameraOf, phoneOnSell, sentIn, shoot } from "./phonePhotoSteps";
import { signedIn } from "./signedIn";

interface Place {
  what: string;
  title: string;
  path: string;
  // What opens the window, one tap after the other.
  taps: string[];
  // On the computer once it is read.
  read: (page: Page) => Locator;
}

const places: Place[] = [
  {
    what: "RF-VE-05: la hoja del cuaderno",
    title: "Sacarle una foto al cuaderno",
    path: "/sales",
    taps: ["Cargar ventas en papel", "Sacarle una foto al cuaderno"],
    read: (page) => page.getByText(/^Se leyeron/),
  },
  {
    what: "RF-CO-04: la factura de un proveedor",
    title: "Sacarle una foto a la factura",
    path: "/invoices",
    taps: ["Fotografiar una factura"],
    read: (page) => page.getByRole("dialog", { name: "Revisá la factura" }),
  },
  {
    what: "RF-RE-03: el comprobante de un costo",
    title: "Sacarle una foto al comprobante",
    path: "/expenses",
    taps: ["Anotar un costo fijo", "Sacarle una foto"],
    read: (page) => page.getByText("Se leyó el comprobante"),
  },
  {
    what: "RF-CO-02: el remito",
    title: "Sacarle una foto al remito",
    path: "/receive",
    taps: ["Sacar la foto"],
    read: (page) => page.getByText("Tornillo autoperforante 8x1 (x100)", { exact: true }),
  },
];

const openWindow = async (page: Page, { path, taps, title }: Place): Promise<Locator> => {
  await signedIn(page, path);
  for (const name of taps) await page.getByRole("button", { name, exact: true }).first().click();
  const window = page.getByRole("dialog", { name: title });
  // No camera is on until one is chosen, and the phone's is the main button.
  await expect(window.getByRole("button", { name: /^Usar el celular/ })).toHaveAttribute(
    "data-shortcut",
    "window.main",
  );
  await expect(window.locator("video")).toHaveCount(0);
  return window;
};

for (const place of places) {
  test(`${place.what} se saca con el celular y se lee en la compu`, async ({ page, browser }) => {
    const phone = await phoneOnSell(browser);
    const window = await openWindow(page, place);
    await askPhone(window);
    await cameraOf(phone, place.title).waitFor();
    await shoot(phone, place.title);
    await expect(sentIn(window)).toBeVisible();
    await window.getByRole("button", { name: "Usar esta foto" }).click();
    await expect(place.read(page)).toBeVisible();
    await phone.context().close();
  });

  test(`${place.what} se saca con la cámara de la compu, o se elige un archivo`, async ({ page }) => {
    const window = await openWindow(page, place);
    await byComputer(window);
    await expect(async () => {
      await window.getByRole("button", { name: "Sacar la foto" }).click();
      await expect(window.getByRole("button", { name: "Sacarla de nuevo" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await window.getByRole("button", { name: "Usar esta foto" }).click();
    await expect(place.read(page)).toBeVisible();

    const again = await openWindow(page, place);
    const png =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const chooser = page.waitForEvent("filechooser");
    await again.getByRole("button", { name: "Elegir un archivo" }).click();
    await (
      await chooser
    ).setFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
    await expect(place.read(page)).toBeVisible();
  });
}

test("RF-GE-19 RF-US-22: el servidor deja pedir solo la foto de lo que cada persona puede hacer", async ({
  page,
  baseURL,
}) => {
  // Of these, the account may only note fixed costs.
  await signedIn(page, "/expenses", e2eIssuerToken);
  const statusOf = async (action: string, purpose: string): Promise<number> => {
    const headers = {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(baseURL),
    };
    const data = { id: "ask", purpose, isOpen: false, productId: null };
    return (await page.request.post(`/api/receive/${action}`, { data, headers })).status();
  };
  for (const action of ["askPhoto", "photoClosed"]) {
    expect(await statusOf(action, "receipt")).toBe(200);
    for (const purpose of ["product", "deliveryNote", "invoice", "notebook"])
      expect([purpose, await statusOf(action, purpose)]).toEqual([purpose, 403]);
  }
});
