// RF-LP-02, ADR-0009: some lists bring names of thirty letters without a space; on the phone they go on below, whole.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { expectWhole } from "./largeTextMeasure";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const long = "ABROCHADORA.PROF.POT.REG.ACERO/CLAVADORA PLAST. GATILLO";

// Every product on the screen, with such a name.
const rename = (page: Page): Promise<number> =>
  page.evaluate((name) => {
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let count = 0;
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      if (!/^(Llave|Adhesivo|Cinta|Disco|Cable|Cemento)/.test(text.data)) continue;
      text.data = name;
      count += 1;
    }
    return count;
  }, long);

for (const route of ["/catalog", "/price-history", "/count", "/sales"])
  test(`RF-LP-02: ${route} en el celular con nombres largos: nada cortado`, async ({ browser }) => {
    const phone = await phoneContext(browser);
    const page = await phone.newPage();
    await signedIn(page, route, e2ePhoneToken);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    expect(await rename(page)).toBeGreaterThan(0);
    await expectWhole(page);
    await phone.close();
  });
