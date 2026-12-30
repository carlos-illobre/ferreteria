// RF-RS-74: the sheet is sharp at the size it is seen: drawn again at each new one, without drawing the ones it only went through.
import { expect, it, vi } from "vitest";
import { createRedraw } from "./createRedraw";

it("RF-RS-74: drawn at its size, once, and again at another", async () => {
  const draw = vi.fn((width: number) => Promise.resolve(`at ${width}`));
  const show = vi.fn();
  const redraw = createRedraw({ draw, show });
  await redraw(1366);
  await redraw(1366);
  await redraw(1920);
  expect(draw.mock.calls).toEqual([[1366], [1920]]);
  expect(show.mock.calls).toEqual([["at 1366"], ["at 1920"]]);
});

it("RF-RS-74: while one is drawn, only the last size asked for comes after, and the old one is not shown", async () => {
  const draw = vi.fn((width: number) => Promise.resolve(width));
  const show = vi.fn();
  const redraw = createRedraw({ draw, show });
  await Promise.all([redraw(400), redraw(600), redraw(800)]);
  expect(draw.mock.calls).toEqual([[400], [800]]);
  expect(show.mock.calls).toEqual([[800]]);
});

it("RF-RS-74: what this device cannot draw leaves the sheet as it was, and the next size is drawn", async () => {
  const draw = vi.fn((width: number) => Promise.resolve(width)).mockRejectedValueOnce(new Error("too big"));
  const show = vi.fn();
  const redraw = createRedraw({ draw, show });
  await redraw(5000);
  expect(show).not.toHaveBeenCalled();
  await redraw(800);
  expect(show.mock.calls).toEqual([[800]]);
});
