// RNF-08 ADR-0027 §3 RF-GE-05 RF-US-10: «Salir» while a change still waits for its «Deshacer» (a recurring cost
// confirmed in Costos fijos). It was already done for the person, so it goes first, while the session is theirs, and
// only then the session ends; if it cannot go, its notice stays on Ingreso: nothing is lost silently.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const CONFIRM = "/api/expenses/confirm";
const SIGN_OUT = "/api/login/signOut";

// The confirmation and the sign-out, in the order the browser sent them.
const posts = (page: Page): string[] => {
  const sent: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path === CONFIRM || path === SIGN_OUT) sent.push(path);
  });
  return sent;
};

// One recurring cost confirmed (its «Deshacer» still on), then «Salir» at once. The session stays on the server: the
// other tests sign in with it.
const confirmAndLeave = async (page: Page): Promise<void> => {
  await page.route("**/api/login/signOut", (route) => route.fulfill({ json: {} }));
  await signedIn(page, "/expenses");
  await page.getByRole("radio", { name: "Lista" }).click();
  await page.getByRole("button", { name: "Confirmar" }).first().click();
  await expect(page.getByRole("button", { name: "Deshacer" })).toBeVisible();
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
};

test("ADR-0027 §3: «Salir» manda antes lo que esperaba su «Deshacer» y después cierra la sesión", async ({
  page,
}) => {
  const sent = posts(page);
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/expenses/confirm"));
  await confirmAndLeave(page);
  expect((await saved).status()).toBe(200);
  await expect
    .poll(() => sent.filter((path) => path !== "/api/login/qr/new"))
    .toEqual(["/api/expenses/confirm", "/api/login/signOut"]);
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
});

test("RF-GE-05 RF-US-10: si no se puede mandar al salir, el ingreso lo dice: no se pierde sin avisar", async ({
  page,
}) => {
  const sent = posts(page);
  await page.route("**/api/expenses/confirm", (route) => route.abort("internetdisconnected"));
  await confirmAndLeave(page);
  await expect(page.getByText(/^No se pudo confirmar «/)).toBeVisible();
  // Nobody is in here: it only says so (S11 NEW-13).
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await expect.poll(() => sent, { timeout: 20_000 }).toEqual([CONFIRM, SIGN_OUT]);
});
