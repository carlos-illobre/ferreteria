// CU-06 RF-VE-14: the finder's order with the real server: the best sellers of the last days come with the catalog, and
// are the same on the computer and on the phone, also without internet.
import { expect, type Page, test } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// By name the cable goes before; the disc sold more (db/seed/count.ts).
const discIsFirst = async (page: Page): Promise<void> => {
  await page.getByPlaceholder(/^Buscá un producto/).fill("mm");
  await expect(page.getByRole("option").first()).toContainText("Disco de corte Norton");
};

test("RF-VE-14: lo que más se vende, primero, en la computadora y sin internet", async ({
  page,
  context,
}) => {
  await signedIn(page, "/sell");
  await discIsFirst(page);
  await context.setOffline(true);
  await page.getByPlaceholder(/^Buscá un producto/).fill("");
  await discIsFirst(page);
});

test("RF-VE-14: en el celular, igual", async ({ browser }) => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  await discIsFirst(phone);
  await phone.context().close();
});
