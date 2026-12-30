// Visual tests (ADR-0016): the countdown of the code of Ingreso on the computer (RF-US-02), to mask it; the phone has none.
import type { Locator, Page } from "@playwright/test";

// It moves every second: its ring and its seconds.
export const loginCountdown = (page: Page): Locator[] => {
  const row = page.getByText(/^El código cambia en/).locator("..");
  return [row.locator("svg"), row.locator("b")];
};
