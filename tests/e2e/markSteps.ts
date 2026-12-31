// End-to-end tests of drawing on a capture (RF-EM-04): the report with an invented picture in it, where each dot of the picture is seen, and the
// color of the dots of the picture that comes out.
import { expect, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

export interface Dot {
  x: number;
  y: number;
}
type Color = "pen" | "edge" | "picture" | "other";

// All of it of one gray, which the pen has not.
export const grayPicture = { width: 1000, height: 500 };

const report = (page: Page): Locator => page.getByRole("dialog", { name: /^Reportar/ });
const big = (page: Page): Locator => page.getByRole("dialog", { name: /^Marcar la captura/ });
const canvas = (page: Page): Locator => big(page).locator("canvas");
const button = (page: Page, name: string): Locator => big(page).getByRole("button", { name, exact: true });
const box = (page: Page): Locator => big(page).getByRole("textbox", { name: "Texto de la marca" });

const openReport = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
  await report(page).waitFor();
};

const addPicture = async (page: Page, size = grayPicture): Promise<void> => {
  const data = await page.evaluate(({ width, height }) => {
    const drawn = Object.assign(document.createElement("canvas"), { width, height });
    const pen = drawn.getContext("2d") as CanvasRenderingContext2D;
    pen.fillStyle = "#808080";
    pen.fillRect(0, 0, width, height);
    return drawn.toDataURL("image/png");
  }, size);
  const chooser = page.waitForEvent("filechooser");
  await report(page).getByRole("button", { name: "Sumar" }).click();
  const buffer = Buffer.from(data.replace(/^.*,/, ""), "base64");
  await (await chooser).setFiles({ name: "captura.png", mimeType: "image/png", buffer });
};

const openBig = async (page: Page, name: RegExp): Promise<void> => {
  await report(page).getByRole("button", { name }).click();
  await canvas(page).waitFor();
};

// Where a dot of the picture is on the page, as it is seen now.
const placeOf = (page: Page, dot: Dot): Promise<Dot> =>
  canvas(page).evaluate((element: HTMLCanvasElement, { x, y }) => {
    const around = element.getBoundingClientRect();
    const scale = Math.min(around.width / element.width, around.height / element.height);
    return {
      x: around.left + (around.width - element.width * scale) / 2 + x * scale,
      y: around.top + (around.height - element.height * scale) / 2 + y * scale,
    };
  }, dot);

const drag = async (page: Page, from: Dot, to: Dot): Promise<void> => {
  const [start, end] = [await placeOf(page, from), await placeOf(page, to)];
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
};

const tap = async (page: Page, dot: Dot): Promise<void> => {
  const { x, y } = await placeOf(page, dot);
  await page.mouse.click(x, y);
};

const choose = (page: Page, tool: "Marcar" | "Flecha" | "Texto"): Promise<void> =>
  big(page).getByRole("radio", { name: tool }).click();

// Not faster than a hand: a reader's Enter does nothing (RF-TE-14).
const write = async (page: Page, dot: Dot, text: string): Promise<void> => {
  await tap(page, dot);
  await expect(box(page)).toBeFocused();
  await page.keyboard.type(text);
  await page.waitForTimeout(80);
  await page.keyboard.press("Enter");
  await expect(box(page)).toHaveCount(0);
};

const isPicture = (color: number[]): boolean => color.every((one) => Math.abs(one - 128) < 14);
const isPen = ([red, green, blue]: number[]): boolean =>
  Number(red) > 170 && Number(green) < 90 && Number(blue) < 110;
// Lighter than the picture, though mixed with what is beside it.
const isEdge = (color: number[]): boolean => Math.min(...color) > 150;
const colorOf = (dot: number[]): Color => {
  const color = dot.slice(0, 3);
  if (isPen(color)) return "pen";
  if (isEdge(color)) return "edge";
  return isPicture(color) ? "picture" : "other";
};

// What each dot of the image or the canvas has.
const colorsAt = async (drawn: Locator, dots: Dot[]): Promise<Color[]> => {
  const read = await drawn.evaluate(async (element: HTMLImageElement | HTMLCanvasElement, asked) => {
    if (element instanceof HTMLImageElement) await element.decode();
    const picture = await createImageBitmap(element);
    const canvas = new OffscreenCanvas(picture.width, picture.height);
    const pen = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    pen.drawImage(picture, 0, 0);
    return asked.map(({ x, y }) => [...pen.getImageData(x, y, 1, 1).data]);
  }, dots);
  return read.map(colorOf);
};

// How many of the pen's dots there are in a part of the picture.
const penIn = async (drawn: Locator, from: Dot, to: Dot): Promise<number> => {
  const dots: Dot[] = [];
  for (let y = from.y; y < to.y; y += 2) for (let x = from.x; x < to.x; x += 2) dots.push({ x, y });
  return (await colorsAt(drawn, dots)).filter((color) => color === "pen").length;
};

const sizeOf = (image: Locator): Promise<number[]> =>
  image.evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    return [element.naturalWidth, element.naturalHeight];
  });

// The invented picture, added to a report and open.
const added = /captura «(Imagen|Foto) 1»/;
const openGray = async (page: Page, token?: string): Promise<void> => {
  await signedIn(page, "/customers", token);
  await openReport(page);
  await addPicture(page);
  await openBig(page, added);
};
const done = async (page: Page): Promise<void> => {
  await button(page, "Listo").click();
  await expect(big(page)).toHaveCount(0);
};
// The last capture, as the report shows it.
const small = (page: Page): Locator => report(page).locator("figure img").last();

export const markSteps = {
  ...{ report, big, canvas, button, box, openReport, addPicture, openBig, placeOf },
  ...{ drag, tap, choose, write, colorsAt, penIn, sizeOf },
  ...{ added, openGray, done, small },
};
