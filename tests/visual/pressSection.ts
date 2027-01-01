// Opens a section of Parámetros.
import type { Page } from "@playwright/test";

// Once tapped, the section comes into sight by itself (Disclosure, 60 ms later and little by little): until it is still.
export const pressSection = async (page: Page, section: string): Promise<void> => {
  const summary = page.locator("summary", { hasText: section });
  await summary.click();
  await summary.evaluate(async (one) => {
    const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
    let [top, stillFor] = [NaN, 0];
    await wait(100);
    while (stillFor < 5) {
      await wait(30);
      const now = one.getBoundingClientRect().top;
      stillFor = now === top ? stillFor + 1 : 0;
      top = now;
    }
  });
};
