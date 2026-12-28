// ADR-0030 §1: a server that restarts answers 502 for a moment, and the browser closes the event channel for good. It
// opens again by itself, with the screens as they were, and what was sent meanwhile is asked for.
import { type Browser, expect, type Page, test } from "@playwright/test";
import { e2ePhoneToken, e2eToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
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
