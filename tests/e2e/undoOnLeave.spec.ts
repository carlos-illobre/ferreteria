// RNF-08 ADR-0027 §3 RF-GE-05 RF-US-10: «Salir» while a change still waits for its «Deshacer» (a recurring cost
// confirmed in Costos fijos). It was already done for the person, so it goes first, while the session is theirs, and
// only then the session ends; if it cannot go, the person is asked: nothing is lost silently.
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
// The answer to the sign-out is made up and the session stays open: the page that loads again finds it and closes it once
// more (S11 NEW-22).
const inOrder = (sent: string[]): string[] => [...new Set(sent)];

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
};
const isOut = (page: Page): Promise<void> => expect(page.getByText("Entrá con tu celular")).toBeVisible();

test("ADR-0027 §3: «Salir» manda antes lo que esperaba su «Deshacer» y después cierra la sesión", async ({
  page,
}) => {
  const sent = posts(page);
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/expenses/confirm"));
  await confirmAndLeave(page);
  await isOut(page);
  expect((await saved).status()).toBe(200);
  await expect.poll(() => inOrder(sent)).toEqual(["/api/expenses/confirm", "/api/login/signOut"]);
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
});

test("RF-GE-05 RF-US-10: si no se puede mandar al salir, lo pregunta; salir igual lo pierde, sabiéndolo", async ({
  page,
}) => {
  const sent = posts(page);
  await page.route("**/api/expenses/confirm", (route) => route.abort("internetdisconnected"));
  await confirmAndLeave(page);
  const asked = page.getByRole("dialog", { name: "Falta guardar algo antes de salir" });
  await expect(asked.getByText(/^Confirmar «/)).toBeVisible();
  // It is no sale: nothing about loading it from paper.
  await expect(
    asked.getByText("Si salís igual, lo que no se guardó se pierde.", { exact: true }),
  ).toBeVisible();
  expect(sent).toEqual([CONFIRM]);
  await asked.getByRole("button", { name: "Salir igual" }).click();
  await isOut(page);
  await expect.poll(() => inOrder(sent)).toEqual([CONFIRM, SIGN_OUT]);
  await expect(page.getByText(/^No se pudo confirmar «/)).toHaveCount(0);
});
