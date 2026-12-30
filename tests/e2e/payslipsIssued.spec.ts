// CU-26 RF-RS-25 RF-RS-28 RF-RS-29 RF-RS-31 RF-RS-41 RF-RS-43 RF-RS-44 RF-RS-49: an issued receipt against the server: issued, printed,
// downloaded, signed, voided and made again. With a business and somebody of its own.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { e2eIssuerToken, e2eNow, e2eReceiptToken } from "./e2eSession";
import { watchReach } from "./keyboardReach";
import { walkAll } from "./keyboardWalks";
import { fullSheet } from "./payslipFull";
import { openApproved, setMail } from "./payslipReady";
import { payslipSteps } from "./payslipSteps";
import { phoneContext } from "./phoneContext";
import { addFingerprintReader } from "./phoneFingerprint";
import { signedIn } from "./signedIn";

const { button, show } = payslipSteps;
const sheetOf = (page: Page): Locator => page.getByRole("img", { name: /^Recibo N\.º/ });
const countIn = (pdf: Buffer, what: RegExp): number => pdf.toString("latin1").match(what)?.length ?? 0;

const issue = async (page: Page): Promise<void> => {
  await button(page, "Emitir").click();
  const dialog = page.getByRole("dialog", { name: "Emitir el recibo" });
  // RF-GE-14: without the deposit it says so, and stays.
  await button(dialog, "Emitir").click();
  await expect(dialog.getByRole("status")).toHaveText("Falta el último depósito de aportes.");
  await dialog.getByLabel("Último depósito de aportes").click();
  await page.locator('[data-day="2026-12-10"]').click();
  // RF-RS-33: it is of the month before, unless they say another.
  await expect(dialog.getByLabel("De qué mes es ese depósito")).toHaveValue("Noviembre 2026");
  // RF-GE-16: a date that is not allowed is never changed for another one: it stays, says why, and nothing is issued.
  await dialog.getByLabel("Se pagó el").fill("17/12/2026");
  await button(dialog, "Emitir").click();
  await expect(dialog.getByText("Tiene que ser hasta el 16/12/2026.").first()).toBeVisible();
  await dialog.getByLabel("Se pagó el").fill("16/12/2026");
  await button(dialog, "Emitir").click();
};

test("CU-26 RF-RS-28 RF-RS-41 RF-RS-44: se emite, se imprime, se descarga y se marca firmado", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openApproved(page);
  await issue(page);
  await expect(page.getByText("Falta la firma", { exact: true }).first()).toBeVisible();
  await expect(sheetOf(page)).toBeVisible();

  // Two alike go to the paper, and nothing of the screen.
  await page.evaluate(() => (window.print = () => (document.body.dataset["printed"] = "")));
  await button(page, "Imprimir").click();
  await expect(page.locator("body[data-printed]")).toBeVisible();
  const paper = await page.pdf({ preferCSSPageSize: true });
  const found = [/\/Type\s*\/Page\b/g, /\/Subtype\s*\/Image\b/g, /\/Type\s*\/Font\b/g].map((what) =>
    countIn(paper, what),
  );
  // Two sheets, their two pictures and not a letter of the screen.
  expect(found).toEqual([2, 2, 0]);
  // RF-RS-49: printed, they are gone.
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await expect(page.locator("body > div[aria-hidden] > img")).toHaveCount(0);

  // RF-RS-41: without an address it says so, and the paper goes on.
  await expect(page.getByText("No tiene un correo cargado. Imprimilo o descargalo.")).toBeVisible();

  const downloading = page.waitForEvent("download");
  await button(page, "Descargar").click();
  expect((await downloading).suggestedFilename()).toBe("Recibo 00000001 - Dora Prueba - 12-2026.pdf");
  await expect(page.getByText("Quedó en Descargas de esta compu")).toBeVisible();

  await button(page, "Marcar firmado").click();
  await button(page, "Firmado").click();
  await expect(page.getByText("Firmado el 16/12/2026")).toBeVisible();
  await button(page, "Sacar la marca").click();
  await expect(button(page, "Marcar firmado")).toBeVisible();

  // RF-TE-02 RF-TE-04: with the keyboard, as keyboardEveryScreen.spec.ts does with the others.
  await watchReach(page);
  await page.reload();
  await expect(sheetOf(page)).toBeVisible();
  await walkAll(page);
});

// The receipt of the test above, sent and opened by its employee. The server is not installed (it listens on a port), so no mail goes out: the token is known (server.mjs).
test("CU-26 RF-RS-36 RF-RS-38 RF-RS-42 RF-RS-67 RF-RS-68 RF-RS-70: se vincula el celular, se manda, y se abre solo con ese celular", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  await signedIn(page, "/payslips", e2eIssuerToken);
  await setMail(page, "empleado2@ejemplo.com");
  await page.goto("/payslips");
  await page.getByText("Dora Prueba").first().click();

  // Without a phone linked it is not sent.
  await expect(page.getByText(/^Primero hay que vincular su celular\./)).toBeVisible();
  await expect(button(page, "Mandar por correo")).toHaveCount(0);
  const asked = page.waitForResponse((response) => response.url().endsWith("/api/payslips/phone/new"));
  await button(page, "Vincular su celular").click();
  const { code } = (await (await asked).json()) as { code: string };
  const counter = page.getByRole("dialog", { name: "Vincular su celular" });
  await expect(counter.getByText(/^Pedile a Dora Prueba que lo escanee/)).toBeVisible();

  // Her phone, with nobody signed in.
  const phone = await (await phoneContext(browser)).newPage();
  await phone.clock.setFixedTime(new Date(e2eNow));
  await addFingerprintReader(phone);
  const requests: string[] = [];
  phone.on("request", (request) => requests.push(request.url() + JSON.stringify(request.headers())));
  await phone.goto(`/recibo#vincular=${code}`);
  await expect(phone.getByText("Hola, Dora Prueba.")).toBeVisible();
  await expect(counter.getByText(/^Fijate que en el celular diga Dora Prueba/)).toBeVisible();
  await button(phone, "Vincular este celular").click();
  await expect(phone.getByText("Este celular quedó vinculado.")).toBeVisible();
  await expect(counter.getByText(/^Quedó vinculado el celular de Dora Prueba/)).toBeVisible();
  await counter.getByRole("button", { name: "Cerrar" }).click();

  await button(page, "Mandar por correo").click();
  const dialog = page.getByRole("dialog", { name: "Mandar por correo" });
  await expect(dialog.getByText("empleado2@ejemplo.com")).toBeVisible();
  await expect(
    dialog.getByText(/^Este es un recibo de prueba: no tiene validez\.\s+Hola, Dora Prueba:/),
  ).toBeVisible();
  await button(dialog, "Mandar").click();
  await expect(page.getByText(/^De prueba: no se mandó/)).toBeVisible();
  await button(page, "Ver cómo salía").click();
  await expect(page.getByRole("dialog", { name: "Cómo salía" })).toContainText("empleado2@ejemplo.com");

  // The link: it says nothing until the fingerprint, and leaves the address at once.
  await phone.goto("about:blank");
  await phone.goto(`/recibo#${e2eReceiptToken}`);
  await expect(button(phone, "Ver mi recibo")).toBeVisible();
  await expect(phone.locator("body")).not.toContainText(/\bDora\b|Comercio Dos|diciembre/i);
  expect(phone.url()).not.toContain("#");
  await button(phone, "Ver mi recibo").click();
  await expect(phone.getByText("Este enlace sirve hasta el 15/01/2027.")).toBeVisible();
  await expect(phone.getByRole("img", { name: "Tu recibo de sueldo" })).toBeVisible();
  const downloading = phone.waitForEvent("download");
  await button(phone, "Descargar").click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("recibo.pdf");
  await expect(button(phone, "Imprimir")).toBeEnabled();
  // Neither secret was ever in an address nor in a header.
  expect(requests.length).toBeGreaterThan(5);
  expect(requests.join("\n")).not.toContain(e2eReceiptToken);
  expect(requests.join("\n")).not.toContain(code);
  // Loaded again, it asks for the mail's link.
  await phone.reload();
  await expect(phone.getByText(/^Abrí otra vez el enlace que te llegó por correo\./)).toBeVisible();

  // Another phone does not open it, and the same QR links no other.
  const other = await (await phoneContext(browser)).newPage();
  await other.clock.setFixedTime(new Date(e2eNow));
  await other.goto(`/recibo#vincular=${code}`);
  await expect(other.getByText(/^Ese código ya no sirve\./)).toBeVisible();

  await page.reload();
  await expect(
    page.getByText(/Lo abrió el 16\/12\/2026 a las \d\d:\d\d\. Vence el 15\/01\/2027\./),
  ).toBeVisible();
  await expect(button(page, "Mandar otra vez")).toBeVisible();
});

// The receipt of the tests above.
test("CU-26 RF-RS-74: la hoja se ve en pantalla completa, tapada como los importes, y al cerrarla no queda nada", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await signedIn(page, "/payslips", e2eIssuerToken);
  await page.getByText("Dora Prueba").first().click();
  await expect(sheetOf(page)).toBeVisible();
  await fullSheet.checkOpenings(page);
  await fullSheet.checkSheet(page);
  await fullSheet.checkExpired(page);
});

test("CU-26 RF-RS-74: en el celular la hoja tapa la ventana y se agranda con dos dedos", async ({
  browser,
}) => {
  const { baseURL } = test.info().project.use;
  const viewport = { width: 390, height: 844 };
  const context = await browser.newContext({ baseURL, viewport, isMobile: true, hasTouch: true });
  await fullSheet.checkPhone(await context.newPage());
  await context.close();
});

// The receipt of the tests above.
test("CU-26 RF-RS-31 RF-RS-43: se busca, se anula con su motivo y se hace otro, que dice a cuál reemplaza", async ({
  page,
}) => {
  await signedIn(page, "/payslips", e2eIssuerToken);
  await show(page);
  await page.getByPlaceholder("Buscá por empleado o por mes").fill("dora diciembre");
  await page.getByRole("radio", { name: /^Falta la firma/ }).click();
  await expect(page.getByText("1 recibo", { exact: true })).toBeVisible();
  await page.getByText("Dora Prueba").click();
  await button(page, "Anular").click();
  const dialog = page.getByRole("dialog", { name: "Anular el recibo" });
  await button(dialog, "Anular").click();
  await expect(dialog.getByRole("status")).toHaveText("Falta el motivo.");
  await dialog.getByLabel("Por qué").fill("La fecha de pago está mal");
  await button(dialog, "Anular").click();
  await expect(page.getByText("Se anuló: La fecha de pago está mal")).toBeVisible();
  await button(page, "Hacer otro").click();
  await expect(page.getByText("Reemplaza al N.º 1, que se anuló.")).toBeVisible();
  await expect(page.getByText("Borrador", { exact: true })).toBeVisible();
});
