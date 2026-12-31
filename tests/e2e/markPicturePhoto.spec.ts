// RF-EM-04: the picture being marked is seen as a printed photo (MarkPicture): its paper says what it is, takes no marks and does not go into
// the picture; and it grows from the small one, unless whoever looks asked for no motion.
import { expect, test } from "@playwright/test";
import { grayPicture, markSteps } from "./markSteps";

const { big, button, canvas, openGray, done, small, colorsAt } = markSteps;

test("RF-EM-04: el papel dice de qué es la captura, no se dibuja en él y no sale en la imagen", async ({
  page,
}) => {
  await openGray(page);
  const caption = big(page).getByText("Captura de «Imagen 1»");
  const top = await caption.evaluate((one) => one.getBoundingClientRect().top);
  const bottom = await canvas(page).evaluate((one) => one.getBoundingClientRect().bottom);
  expect(top).toBeGreaterThanOrEqual(bottom);
  await caption.click();
  await expect(button(page, "Deshacer")).toHaveAttribute("aria-disabled", "true");
  // Begun in the picture, a line may go out of it: it ends at its edge.
  await markSteps.drag(page, { x: 500, y: 300 }, { x: 500, y: 520 });
  await done(page);
  const [width, height] = [grayPicture.width, grayPicture.height];
  expect(await markSteps.sizeOf(small(page))).toEqual([width, height]);
  const dots = [
    { x: 1, y: 1 },
    { x: width - 2, y: height - 2 },
    { x: 500, y: height - 2 },
  ];
  expect(await colorsAt(small(page), dots)).toEqual(["picture", "picture", "pen"]);
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`RF-EM-04: crece desde la captura chica, si no se pidió sin animaciones (${motion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    // What moves the photo, and from where.
    await page.addInitScript(() => {
      const { animate } = Element.prototype;
      const seen: string[] = [];
      Object.assign(window, { seen });
      Element.prototype.animate = function (...said) {
        if (this.querySelector(":scope > canvas")) seen.push(JSON.stringify(said[0]));
        return animate.apply(this, said);
      };
    });
    await openGray(page);
    const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
    expect(seen.map((frames) => /translate\(.*scale\(0\.\d+\)/.test(frames))).toEqual(
      motion === "reduce" ? [] : [true],
    );
    // Once there, the points are where they are seen.
    const photo = canvas(page).locator("xpath=..");
    await expect.poll(() => photo.evaluate((one) => one.getAnimations().length)).toBe(0);
    await markSteps.drag(page, { x: 300, y: 100 }, { x: 700, y: 100 });
    await done(page);
    expect(await colorsAt(small(page), [{ x: 500, y: 100 }])).toEqual(["pen"]);
  });
}
