// RF-EM-04: drawing on a picture, the kit's piece (MarkPicture), in a real browser: the dots that come out, the texts, undoing, and leaving. With
// the finger, markPictureTouch.spec.ts; with the keyboard, markPictureKeys.spec.ts. Reached through the report, which has its own test (reportMarks.spec.ts).
import { expect, test, type Page } from "@playwright/test";
import { type Dot, grayPicture, markSteps } from "./markSteps";

const { report, big, canvas, button, box, drag, tap, choose, write, colorsAt, penIn } = markSteps;
const { added, openGray, done, small } = markSteps;

const question = (page: Page) => page.getByRole("dialog", { name: "¿Descartar los cambios?" });

test("RF-EM-04: lo dibujado queda en la imagen donde se dibujó, con su borde claro y a la resolución de la captura", async ({
  page,
}) => {
  await openGray(page);
  await drag(page, { x: 200, y: 100 }, { x: 800, y: 100 });
  await tap(page, { x: 100, y: 100 });
  await choose(page, "Flecha");
  await drag(page, { x: 200, y: 400 }, { x: 800, y: 400 });
  await choose(page, "Texto");
  await write(page, { x: 400, y: 250 }, "No suma");
  await done(page);
  expect(await markSteps.sizeOf(small(page))).toEqual([grayPicture.width, grayPicture.height]);
  const colors = await colorsAt(small(page), [
    { x: 500, y: 100 },
    { x: 500, y: 60 },
    // A dot.
    { x: 100, y: 100 },
    // The arrow: its shaft, inside its head beside the shaft, and past its tip.
    { x: 300, y: 400 },
    { x: 783, y: 405 },
    { x: 300, y: 411 },
    { x: 830, y: 400 },
  ]);
  expect(colors).toEqual(["pen", "picture", "pen", "pen", "pen", "picture", "picture"]);
  const edges = await canvasEdges(page);
  expect(edges).toBeGreaterThan(0);
  expect(await penIn(small(page), { x: 400, y: 230 }, { x: 500, y: 270 })).toBeGreaterThan(50);
  expect(await penIn(small(page), { x: 600, y: 200 }, { x: 900, y: 300 })).toBe(0);
});

// Light dots right over the line, as it is on the screen.
const canvasEdges = async (page: Page): Promise<number> => {
  await markSteps.openBig(page, added);
  const above: Dot[] = Array.from({ length: 12 }, (_, at) => ({ x: 500, y: 92 + at * 0.5 }));
  const colors = await colorsAt(canvas(page), above);
  await button(page, "Cancelar").click();
  await expect(big(page)).toHaveCount(0);
  return colors.filter((color) => color === "edge").length;
};

test("RF-EM-04: el texto se escribe, se mueve y se corrige; Esc sale primero de él, y sus teclas son suyas", async ({
  page,
}) => {
  await openGray(page);
  await choose(page, "Texto");
  await write(page, { x: 100, y: 100 }, "Acá");
  // From its letters to another place.
  await drag(page, { x: 110, y: 100 }, { x: 610, y: 400 });
  await expect(box(page)).toHaveCount(0);
  expect(await penIn(canvas(page), { x: 90, y: 80 }, { x: 180, y: 120 })).toBe(0);
  expect(await penIn(canvas(page), { x: 590, y: 380 }, { x: 680, y: 420 })).toBeGreaterThan(30);

  await tap(page, { x: 612, y: 400 });
  await expect(box(page)).toHaveValue("Acá");
  await page.keyboard.press("End");
  await page.keyboard.type(" sí");
  // The text's own undo, and a letter with a shortcut: the drawing hears nothing.
  await page.keyboard.press("Control+z");
  await expect(box(page)).toHaveValue(/^Acá/);
  await page.keyboard.press("Escape");
  await expect(box(page)).toHaveCount(0);
  await expect(big(page)).toBeVisible();

  // A touch outside only leaves it.
  await tap(page, { x: 200, y: 200 });
  await page.keyboard.type("Otro");
  await tap(page, { x: 800, y: 100 });
  await expect(box(page)).toHaveCount(0);
  expect(await penIn(canvas(page), { x: 190, y: 180 }, { x: 290, y: 220 })).toBeGreaterThan(30);
});

test("RF-EM-04: un texto largo va en renglones, entero adentro de la imagen, con el cursor en los mismos", async ({
  page,
}) => {
  await openGray(page);
  await choose(page, "Texto");
  await tap(page, { x: 900, y: 480 });
  await page.keyboard.type("el total no cambió al cobrar con otro medio de pago ".repeat(3));
  const rects = [box(page), canvas(page)].map((one) =>
    one.evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect),
  );
  const [text, picture] = (await Promise.all(rects)) as [DOMRect, DOMRect];
  expect(text.bottom).toBeLessThanOrEqual(picture.bottom);
  expect(text.height).toBeGreaterThan(50);
  // The cursor's lines are the picture's.
  expect(await box(page).evaluate((one) => one.scrollHeight - one.clientHeight)).toBeLessThanOrEqual(1);
});

test("RF-EM-04: «Deshacer», Ctrl+Z y «Borrar todo»; abierta de nuevo, sigue donde estaba", async ({
  page,
}) => {
  await openGray(page);
  await expect(button(page, "Deshacer")).toHaveAttribute("aria-disabled", "true");
  await expect(button(page, "Borrar todo")).toHaveAttribute("aria-disabled", "true");
  const middles = [100, 200, 300].map((y) => ({ x: 500, y }));
  const seen = () => colorsAt(canvas(page), middles);
  for (const { y } of middles) await drag(page, { x: 300, y }, { x: 700, y });
  expect(await seen()).toEqual(["pen", "pen", "pen"]);
  await page.keyboard.press("Control+z");
  await expect.poll(seen).toEqual(["pen", "pen", "picture"]);
  await button(page, "Borrar todo").click();
  await expect.poll(seen).toEqual(["picture", "picture", "picture"]);
  await button(page, "Deshacer").click();
  await expect.poll(seen).toEqual(["pen", "pen", "picture"]);
  await done(page);
  await markSteps.openBig(page, added);
  await expect.poll(seen).toEqual(["pen", "pen", "picture"]);
  await button(page, "Deshacer").click();
  await done(page);
  await expect.poll(() => colorsAt(small(page), middles)).toEqual(["pen", "picture", "picture"]);
});

const leaveBy = async (page: Page, way: string): Promise<void> => {
  if (way === "Cancelar") await button(page, way).click();
  else if (way === "Escape") await page.keyboard.press(way);
  else await page.goBack();
};

test("RF-EM-04, RF-GE-13: irse con marcas sin guardar pregunta, también con volver; sin cambios, no", async ({
  page,
}) => {
  await openGray(page);
  await drag(page, { x: 300, y: 100 }, { x: 700, y: 100 });
  for (const leave of ["Cancelar", "Escape", "back", "back"]) {
    await leaveBy(page, leave);
    await question(page).getByRole("button", { name: "Volver" }).click();
    await expect(question(page)).toHaveCount(0);
    expect(await colorsAt(canvas(page), [{ x: 500, y: 100 }])).toEqual(["pen"]);
  }
  await button(page, "Cancelar").click();
  await question(page).getByRole("button", { name: "Descartar" }).click();
  await expect(big(page)).toHaveCount(0);
  await expect(report(page)).toBeVisible();
  expect(await colorsAt(small(page), [{ x: 500, y: 100 }])).toEqual(["picture"]);

  for (const leave of ["Escape", "back"]) {
    await markSteps.openBig(page, added);
    await leaveBy(page, leave);
    await expect(big(page)).toHaveCount(0);
    await expect(report(page)).toBeVisible();
  }
});
