// RF-US-01 RF-US-02 (ADR-0031 §4): any camera opens the link of the computer's QR, the phone asks for the fingerprint by
// itself and the computer goes in, and the phone with it, whatever Ferrebress is doing on that phone: with its session, signed out, already open
// on Ingreso or on another screen. The fingerprint alone says who it is; of an account no longer authorized, or on a phone
// that has none, nobody goes in. The published version always: publishedVersion.spec.ts.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { e2eLeavingEmail, e2eLeavingPhoneToken, e2eNow, e2eToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { addFingerprintReader, nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn } from "./signedIn";

const IN = "Listo: la compu ya entró";

// The computer on Ingreso, and the link in its QR.
const linkOn = async (computer: Page): Promise<string> => {
  await computer.clock.setFixedTime(new Date(e2eNow));
  const next = nextCode(computer);
  await computer.goto("/");
  return next;
};

const isIn = async (computer: Page, phone: Page): Promise<void> => {
  await expect(phone.getByText(IN)).toBeVisible();
  await expect(computer).toHaveURL(/\/sell$/);
  await expect(computer.getByRole("button", { name: "Usuario1" })).toBeVisible();
  // The phone too, with the same fingerprint, on its first screen.
  await expect(phone).toHaveURL(/\/sell$/);
  await expect(phone.getByRole("button", { name: "Más" }).last()).toBeVisible();
};

// How Ferrebress is on the phone when the link opens.
const states: [string, (phone: Page) => Promise<void>][] = [
  ["abierto en Vender, con su sesión", async () => undefined],
  ["sin sesión", async (phone) => phone.context().clearCookies()],
];
for (const [state, arrange] of states)
  test(`RF-US-02: el enlace del QR, con Ferrebress ${state} en el celular: la huella se pide sola y la compu entra`, async ({
    page,
    browser,
  }) => {
    const phone = await phoneWithFingerprint(browser);
    await arrange(phone);
    const link = await linkOn(page);
    const asked: string[] = [];
    phone.on("request", (request) => asked.push(request.url()));
    await phone.goto(link);
    await isIn(page, phone);
    // The code left the address, and no address asked to the server ever had it.
    expect(phone.url()).not.toContain("qr=");
    expect(asked.filter((url) => url.includes(link.slice(-22)) && !url.includes("#"))).toEqual([]);
    // It served once.
    const again = await phone.context().newPage();
    await again.goto(link);
    await expect(again.getByText("Ese código ya no sirve.")).toBeVisible();
    await phone.context().close();
  });

test("RF-US-02: con Ferrebress ya abierto en el ingreso, sin sesión, solo cambia el enlace y también la pide, y los dos quedan adentro", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithFingerprint(browser);
  await phone.context().clearCookies();
  await phone.goto("/");
  await expect(phone.getByText("Iniciá sesión")).toBeVisible();
  const link = await linkOn(page);
  await phone.evaluate((hash) => (location.hash = hash), new URL(link).hash);
  await isIn(page, phone);
  const [cookie] = await phone.context().cookies();
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  // It is a session of its own: it stays in after a reload.
  await phone.reload();
  await expect(phone).toHaveURL(/\/sell$/);
  await phone.context().close();
});

test("RF-US-02 RF-US-33: en un celular sin huella, manda a Google y no gasta el código: el dueño entra igual", async ({
  page,
  browser,
}) => {
  const owner = await phoneWithFingerprint(browser);
  const link = await linkOn(page);
  const stranger = await (await phoneContext(browser)).newPage();
  await addFingerprintReader(stranger);
  await stranger.goto(link);
  await expect(stranger.getByText("Primero entrá con Google")).toBeVisible();
  await stranger.context().close();
  await owner.goto(link);
  await isIn(page, owner);
  await owner.context().close();
});

const takeAway = async (browser: Browser, email: string): Promise<void> => {
  const { baseURL } = test.info().project.use;
  const page = await (await browser.newContext({ baseURL: String(baseURL) })).newPage();
  await signedIn(page, "/users", e2eToken);
  const headers = {
    "Idempotency-Key": crypto.randomUUID(),
    "X-Api-Version": String(apiVersion),
    Origin: String(baseURL),
  };
  const response = await page.request.post("/api/admin/removeUser", { data: { email }, headers });
  expect(response.status()).toBe(200);
  await page.context().close();
};

test("RF-US-01 RF-US-02: la huella de una cuenta que ya no está autorizada no hace entrar a la compu", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithFingerprint(browser, { token: e2eLeavingPhoneToken });
  await takeAway(browser, e2eLeavingEmail);
  const link = await linkOn(page);
  await phone.goto(link);
  await expect(phone.getByText("Primero entrá con Google")).toBeVisible();
  await expect(phone.getByText(IN)).toHaveCount(0);
  await expect(page).not.toHaveURL(/\/sell$/);
  await phone.context().close();
});
