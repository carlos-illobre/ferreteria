// Visual tests (ADR-0016): the countdown of «Confirmá que sos vos» on the computer (RF-US-29), to mask it; the phone has none.
import type { Locator, Page } from "@playwright/test";
import { isPhone } from "./isPhone";

// The countdown moves every second: its number keeps one width, so its centered sentence stays.
export const countdown = async (page: Page): Promise<Locator[]> => {
  if (isPhone()) return [];
  const left = page.getByText(/^El código cambia en/).locator("b");
  await left.evaluate((number) => Object.assign(number.style, { display: "inline-block", width: "28px" }));
  return [left];
};
