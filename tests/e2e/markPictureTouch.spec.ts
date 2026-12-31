// RF-EM-04: drawing on a picture (MarkPicture) with the finger, on a phone with three dots for each of its own that turns halfway.
import { expect, test } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { type Dot, grayPicture, markSteps } from "./markSteps";

const { big, canvas, button, box, openGray, small, colorsAt, penIn } = markSteps;

test("RF-EM-04: con el dedo, en un celular que gira a la mitad, la marca queda donde se la vio", async ({
  browser,
}) => {
  const { baseURL } = test.info().project.use;
  const context = await browser.newContext({
    ...{ baseURL: String(baseURL), serviceWorkers: "block", locale: "es-AR" },
    ...{ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  });
  const page = await context.newPage();
  try {
    await openGray(page, e2ePhoneToken);
    const client = await context.newCDPSession(page);
    const touch = async (type: "touchStart" | "touchMove" | "touchEnd", dots: Dot[]): Promise<void> => {
      const touchPoints = await Promise.all(dots.map((dot) => markSteps.placeOf(page, dot)));
      await client.send("Input.dispatchTouchEvent", { type, touchPoints });
    };
    const before = await canvas(page).boundingBox();
    await touch("touchStart", [{ x: 200, y: 100 }]);
    await touch("touchMove", [{ x: 400, y: 100 }]);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(async () => (await canvas(page).boundingBox())?.width).not.toBe(before?.width);
    await touch("touchMove", [{ x: 400, y: 400 }]);
    await touch("touchMove", [{ x: 800, y: 400 }]);
    await touch("touchEnd", []);

    // A tap opens a text, and the letters go to it: the page's own mouse after the finger does not take the cursor away.
    // A finger that comes right after the other is, for the browser, still the drag.
    await expect(async () => {
      await big(page).getByRole("radio", { name: "Texto" }).tap();
      await expect(big(page).getByRole("radio", { name: "Texto" })).toBeChecked({ timeout: 500 });
    }).toPass();
    const { x, y } = await markSteps.placeOf(page, { x: 600, y: 200 });
    await page.touchscreen.tap(x, y);
    await expect(box(page)).toBeFocused();
    // As big as a phone needs it to write without enlarging the page.
    expect(
      await box(page).evaluate((one) => Math.round(parseFloat(getComputedStyle(one).fontSize))),
    ).toBeGreaterThanOrEqual(16);
    await page.keyboard.type("Acá");
    await button(page, "Listo").tap();
    await expect(big(page)).toHaveCount(0);
    expect(await markSteps.sizeOf(small(page))).toEqual([grayPicture.width, grayPicture.height]);
    const drawn = [
      { x: 300, y: 100 },
      { x: 400, y: 250 },
      { x: 600, y: 400 },
      { x: 700, y: 100 },
      { x: 200, y: 400 },
    ];
    expect(await colorsAt(small(page), drawn)).toEqual(["pen", "pen", "pen", "picture", "picture"]);
    expect(await penIn(small(page), { x: 600, y: 160 }, { x: 760, y: 240 })).toBeGreaterThan(50);
  } finally {
    await context.close();
  }
});
