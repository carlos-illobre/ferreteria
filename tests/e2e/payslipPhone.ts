// End-to-end tests of Recibos de sueldo: the employee's phone: linked at the counter, and the page of the mail's link (RF-RS-67 to RF-RS-74, ADR-0063).
import { type Browser, expect, type Page } from "@playwright/test";
import { e2eNow, e2eReceiptToken } from "./e2eSession";
import { payslipSteps } from "./payslipSteps";
import { phoneContext } from "./phoneContext";
import { addFingerprintReader } from "./phoneFingerprint";

const { button } = payslipSteps;

interface Linked {
  phone: Page;
  // The one of the QR.
  code: string;
  // All it asked for, with its headers.
  requests: string[];
}

// page: the receipt of Dora Prueba, open.
const link = async (page: Page, browser: Browser): Promise<Linked> => {
  // Without a phone linked it is not sent.
  await expect(page.getByText(/^Primero hay que vincular su celular\./)).toBeVisible();
  await expect(button(page, "Mandar por correo")).toHaveCount(0);
  // Closed at the counter, its QR ends too.
  const ended = page.waitForResponse((response) => response.url().endsWith("/api/payslips/phone/close"));
  await button(page, "Vincular su celular").click();
  await expect(page.getByRole("img", { name: "Código para vincular el celular" })).toBeVisible();
  // RF-TE-08 RF-TE-09: Tab goes round inside, and Esc closes it.
  for (let n = 0; n < 4; n += 1) {
    await page.keyboard.press("Tab");
    await expect(page.locator('[role="dialog"] :focus')).toHaveCount(1);
  }
  await page.keyboard.press("Escape");
  expect((await ended).status()).toBe(200);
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
  return { phone, code, requests };
};

const open = async (phone: Page): Promise<void> => {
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
  // RF-RS-74: the shared full screen (payslipFull.ts tries all of it).
  await button(phone, "Pantalla completa").click();
  const full = phone.getByRole("dialog", { name: "Tu recibo de sueldo" });
  await expect(full.getByRole("img")).toHaveCount(2);
  await button(full, "Cerrar").click();
  await expect(full).toHaveCount(0);
  await phone.getByRole("img", { name: "Tu recibo de sueldo" }).dblclick();
  await expect(full).toBeVisible();
  await phone.goBack();
  await expect(full).toHaveCount(0);
  await expect(button(phone, "Descargar")).toBeVisible();
};

const checkGone = async ({
  phone,
  browser,
  code,
}: {
  phone: Page;
  browser: Browser;
  code: string;
}): Promise<void> => {
  // Loaded again, it asks for the mail's link.
  await phone.reload();
  await expect(phone.getByText(/^Abrí otra vez el enlace que te llegó por correo\./)).toBeVisible();

  // Another phone does not open it, and the same QR links no other.
  const other = await (await phoneContext(browser)).newPage();
  await other.clock.setFixedTime(new Date(e2eNow));
  await other.goto(`/recibo#vincular=${code}`);
  await expect(other.getByText(/^Ese código ya no sirve\./)).toBeVisible();
};

export const payslipPhone = { link, open, checkGone };
