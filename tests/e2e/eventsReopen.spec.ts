// ADR-0030 §1: a server that restarts answers 502 for a moment, and the browser closes the event channel for good. It
// opens again by itself, with the screens as they were, and what was sent meanwhile is asked for. So it does when the
// session ended and the person comes back in over the screen (RF-US-10).
import { type Browser, expect, type Page, test } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { e2eNow, e2ePhoneToken, e2eToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { restartingServer } from "./restartingServer";
import { signedIn } from "./signedIn";

// Two tries of the channel, with their longest waits.
const reopened = { timeout: 15_000 };

const computer = async (browser: Browser, url: string): Promise<Page> => {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  await signedIn(page, url, e2eToken);
  return page;
};

test("the computer sees the phone again and what changed meanwhile, without touching anything", async ({
  browser,
}) => {
  const server = await restartingServer();
  const page = await computer(browser, `${server.origin}/catalog`);
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, `${server.origin}/sell`, e2ePhoneToken);
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const byPhone = page.getByRole("button", { name: /Escanear con el celular/ });
  await expect(byPhone).toBeVisible();

  server.goDown();
  // The browser tries once by itself, about 3 s later, and gives up with the 502.
  await expect.poll(() => server.refused, reopened).toContain("/api/events");
  const missed = page.waitForRequest(/\/api\/catalog\/changes/, reopened);
  const back = [page, phone].map((one) =>
    one.waitForResponse((answer) => answer.url().endsWith("/api/events") && answer.ok(), reopened),
  );
  server.comeBack();
  await Promise.all([missed, ...back]);
  expect(server.refused.filter((path) => path === "/api/events").length).toBeLessThanOrEqual(2);

  // And they do talk: the phone opens its camera for the computer.
  await byPhone.click();
  await expect(phone.getByRole("dialog", { name: "Escanear" })).toBeVisible();
  await page.context().close();
  await phone.context().close();
  await server.close();
});

const scan = async (phone: Page, code: string): Promise<void> => {
  await phone.goto("/");
  await phone.evaluate((read) => (globalThis.e2eCode = read), code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(phone.getByText("Listo: la compu ya entró")).toBeVisible();
};

// Within the test's own time: it is asked for before the phone signs in.
const channel = (page: Page, status: number): Promise<unknown> =>
  page.waitForResponse((answer) => answer.url().endsWith("/api/events") && answer.status() === status);

test("RF-US-10: the session ended; signing in again over the screen, the channel is back", async ({
  page,
  browser,
}) => {
  // It waits for the browser's own try and for the app's.
  test.slow();
  const phone = await phoneWithFingerprint(browser);
  // A session of its own: it is ended for real.
  await page.clock.setFixedTime(new Date(e2eNow));
  const first = nextCode(page);
  // At rest: a request of its start that found the session ended would open the sign-in by itself.
  const start = ["/api/settings/shortcuts", "/api/catalog/full"].map((path) =>
    page.waitForResponse((one) => one.url().endsWith(path) && one.ok()),
  );
  const opened = channel(page, 200);
  await page.goto("/");
  await scan(phone, await first);
  await expect(page).toHaveURL(/\/sell$/);
  await Promise.all([opened, ...start]);
  // The whole catalog is in: the finder says so. Playwright does not always tell that its download, read bit by bit, ended.
  await expect(page.getByPlaceholder("Buscá un producto para sumarlo")).toBeVisible();

  const ended = channel(page, 401);
  // Asked for from here on: on a slow page, a late request may find the session ended and open the sign-in first.
  const code = nextCode(page);
  await page.request.post("/api/login/signOut", {
    data: {},
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(test.info().project.use.baseURL),
    },
  });
  await ended;
  // The last try, after asking for the account: from here on it is not tried again.
  await channel(page, 401);

  const back = channel(page, 200);
  // Also with the sign-in already over the screen, where the mouse cannot reach it.
  await page
    .getByRole("button", { name: "Ventas del día y caja", includeHidden: true })
    .dispatchEvent("click");
  await expect(page.getByRole("dialog", { name: "Se cerró la sesión" })).toBeVisible();
  await scan(phone, await code);
  await expect(page.getByText("Listo: entraste de nuevo")).toBeVisible();
  await back;
  await phone.context().close();
});
