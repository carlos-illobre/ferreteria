// RF-US-10 (S1 UI-2): another account signing in over an expired session, on the real backend: the screen opens again
// for whoever is in now, and what the one before had asked is not repeated in the new one's name: not even a save
// that failed and waits for «Reintentar» (S3 PAN-1).
// First in the run: the computer codes a network may hold at once run out by the end
// (modules/signin/server/computerCodes.ts).
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2eNoRolesToken, e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// The computer's next code, as the server gives it to the screen.
const nextCode = (page: Page): Promise<string> =>
  page
    .waitForResponse((response) => response.url().endsWith("/api/login/qr/new"))
    .then(async (response) => ((await response.json()) as { code: string }).code);

// The first invented user's phone, back from Google with its fingerprint registered, on Ingreso.
const otherPhone = async (browser: Browser): Promise<Page> => {
  const context = await phoneContext(browser);
  const phone = await context.newPage();
  const cdp = await context.newCDPSession(phone);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  await signedIn(phone, "/?google=in", e2ePhoneToken);
  await phone
    .getByRole("dialog", { name: "Registrá tu huella" })
    .getByRole("button", { name: "Registrar la huella" })
    .click();
  await expect(phone).toHaveURL(/\/sell$/);
  await phone.goto("/");
  return phone;
};

const scan = async (phone: Page, code: string): Promise<void> => {
  await phone.evaluate((read) => (globalThis.e2eCode = read), code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await phone
    .getByRole("dialog", { name: "Confirmá la compu" })
    .getByRole("button", { name: "Sí, soy yo" })
    .click();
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
  await page.context().clearCookies();
  const code = nextCode(page);
  const sent: number[] = [];
  page.on("response", (response) => {
    const isSave = response.request().method() === "POST";
    if (isSave && response.url().endsWith("/api/settings/preferences")) sent.push(response.status());
  });
  await page.getByRole("radio", { name: /Bosque/ }).click();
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
