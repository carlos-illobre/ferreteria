// ADR-0007: with less motion asked on the device, a screen is in its place from its first moment: nothing waits for its turn to
// come in, to jump later from under the pointer.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

for (const path of ["/users", "/reports"])
  test(`${path}: nothing waits to come in`, async ({ page }) => {
    await signedIn(page, path);
    await expect(page.locator("[data-screen]")).not.toBeEmpty();
    const waiting = await page.evaluate(() => {
      const delays = (style: CSSStyleDeclaration): string[] =>
        `${style.animationDelay}, ${style.transitionDelay}`.split(", ");
      return [...document.querySelectorAll("*")]
        .filter((one) =>
          ["", "::before", "::after"].some((part) =>
            delays(getComputedStyle(one, part)).some((delay) => delay !== "0s"),
          ),
        )
        .map((one) => one.className.toString());
    });
    expect(waiting).toEqual([]);
  });
