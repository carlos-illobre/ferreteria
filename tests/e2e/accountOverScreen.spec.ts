// RF-US-10 (S1 UI-2): another account signing in over an expired session, on the real backend: the screen opens again
// for whoever is in now, and what the one before had asked is not repeated in the new one's name: not even a save
// that failed and waits for «Reintentar» (S3 PAN-1).
// First in the run: the computer codes a network may hold at once run out by the end
// (modules/signin/server/computerCodes.ts).
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2eNoRolesToken } from "./e2eSession";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn } from "./signedIn";

// The first invented user's phone, back from Google with its fingerprint registered, on Ingreso.
const otherPhone = async (browser: Browser): Promise<Page> => {
  const phone = await phoneWithFingerprint(browser);
  await phone.goto("/");
  return phone;
};

const scan = async (phone: Page, code: string): Promise<void> => {
  await phone.evaluate((read) => (globalThis.e2eCode = read), code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(phone.getByText("Listo: la compu ya entró")).toBeVisible();
};

test("S1 UI-2 RF-US-10 S3 PAN-1: si entra otra cuenta sobre la sesión vencida, la pantalla carga de nuevo y no repite lo de la anterior", async ({
  page,
  browser,
}) => {
  const phone = await otherPhone(browser);
  await signedIn(page, "/settings", e2eNoRolesToken);
  await page.getByText("Cómo se ve").waitFor();
  // S3 PAN-1: a report that could not be sent waits for «Reintentar».
  const reports: string[] = [];
  await page.route("**/api/feedback/send", (route) => {
    reports.push(route.request().url());
    return route.abort("internetdisconnected");
  });
  await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
  const report = page.getByRole("dialog", { name: "Reportar un error o una mejora" });
  await report.waitFor();
  await report.getByLabel("Qué pasó").fill("El tema no cambió al tocarlo");
  await report.getByRole("button", { name: "Mandar" }).click();
  await expect(page.getByText("No se pudo mandar el reporte")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(report).toBeHidden();
  await page.unroute("**/api/feedback/send");
  const code = nextCode(page);
  await page.context().clearCookies();
  const sent: number[] = [];
  page.on("response", (response) => {
    const isSave = response.request().method() === "POST";
    if (isSave && response.url().endsWith("/api/settings/preferences")) sent.push(response.status());
  });
  // Something the page asks by itself may meet the closed session first, and its window cover the button.
  await page.evaluate(() =>
    document.querySelector<HTMLElement>('[role="radio"][aria-checked="false"]')?.click(),
  );
  await expect(page.getByRole("dialog", { name: "Se cerró la sesión" })).toBeVisible();
  await scan(phone, await code);
  await expect(page.getByText("Listo: entraste de nuevo")).toBeVisible();
  // The frame and the screen, loaded again, are the new account's.
  await expect(page.getByRole("button", { name: "Usuario1" })).toBeVisible();
  await expect(page.locator("section").getByText("usuario1@ejemplo.com")).toBeVisible();
  expect(sent).toEqual([401]);
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  expect(reports).toHaveLength(1);
  await phone.context().close();
});
