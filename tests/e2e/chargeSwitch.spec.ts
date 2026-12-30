// CU-09 RF-VE-15: the window with the browser's own buttons, with its switch in a hurry, and on the phone.
import { expect, test } from "@playwright/test";
import { add, button, clicksOver, done, hold, sale, sent } from "./chargeSteps";
import { chargeWindow } from "./confirmCharge";
import { e2eCarefulPhoneToken, e2eCarefulToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

test("back and forward in the browser: the window does not come by itself", async ({ page }) => {
  await signedIn(page, "/sales");
  await sale(page);
  await button(page).click();
  await expect(chargeWindow(page)).toBeVisible();
  await page.goBack();
  await page.waitForTimeout(500);
  await page.goForward();
  await page.waitForTimeout(1000);
  await expect(chargeWindow(page)).toHaveCount(0);
  expect(await done(page).count()).toBe(0);
});

test("the switch in a hurry: the page, the server and a reload say the same; off, a held Enter and a double click charge once; the others keep asking", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/settings", e2eCarefulToken);
  const sw = page.getByRole("switch", { name: "Confirmar antes de cobrar" });
  await expect(sw).toBeChecked();
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/chargeAsk")) posts.push(r.postData() ?? "");
  });
  for (let i = 0; i < 5; i += 1) await sw.click();
  await page.waitForTimeout(1500);
  const shown = await sw.isChecked();
  const server = await page.evaluate(
    async () =>
      ((await (await fetch("/api/login/account")).json()) as { asksBeforeCharge: boolean }).asksBeforeCharge,
  );
  expect(shown).toBe(server);
  if (shown) {
    await sw.click();
    await expect(sw).not.toBeChecked();
  }

  await sale(page, e2eCarefulToken);
  const all = sent(page);
  await button(page).focus();
  await hold(page, 1200);
  await expect(done(page)).toHaveCount(1);
  await expect(chargeWindow(page)).toHaveCount(0);
  await expect.poll(() => all.length, { timeout: 8000 }).toBe(1);
  await add(page, "cable", /Cable unipolar/);
  const r = page.getByRole("radio", { name: /^100/ });
  if (await r.count()) await r.first().click();
  await button(page).dblclick();
  await expect.poll(() => all.length, { timeout: 8000 }).toBe(2);
  await page.waitForTimeout(1000);
  expect(all.length).toBe(2);

  const other = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  await sale(other);
  await button(other).click();
  await expect(chargeWindow(other)).toBeVisible();
  await other.context().close();
  await signedIn(page, "/settings", e2eCarefulToken);
  await sw.click();
  await expect(sw).toBeChecked();
});

test("on the phone, a double tap on «Cobrar» of the sheet only asks", async ({ browser }) => {
  const page = await (await phoneContext(browser)).newPage();
  await signedIn(page, "/sell", e2eCarefulPhoneToken);
  await page.getByPlaceholder("Buscá un producto").fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await page
    .getByRole("button", { name: /Cable unipolar/ })
    .first()
    .click();
  await page.getByRole("radio", { name: /^100/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
  await page.getByRole("button", { name: "Cobrar", exact: true }).click();
  await page.waitForTimeout(500);
  await clicksOver(page, button(page), [150, 700]);
  expect(await done(page).count()).toBe(0);
  await expect(chargeWindow(page)).toBeVisible();
  await page.context().close();
});
