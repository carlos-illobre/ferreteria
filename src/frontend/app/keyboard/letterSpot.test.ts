// RF-TE-22: where the letters of the shortcuts go.
import { expect, it } from "vitest";
import { letterSpot } from "./letterSpot";

const page = { left: 0, top: 0, right: 1366, bottom: 768 };
const button = { left: 300, top: 100, right: 400, bottom: 140 };

it("RF-TE-22: on the corner of its button, beside a text, or at the end of a row", () => {
  expect(letterSpot(button, [page], "corner")).toEqual({ left: 289, top: 89 });
  expect(letterSpot(button, [page], "beside")).toEqual({ left: 270, top: 108 });
  expect(letterSpot(button, [page], "row")).toEqual({ left: 367, top: 93 });
});

it("RF-TE-22: whole on the screen, with a button at its edge", () => {
  expect(letterSpot({ ...button, left: 4, top: 4 }, [page], "corner")).toEqual({ left: 2, top: 2 });
});

it("RF-TE-22: none over a button scrolled out of sight", () => {
  const list = { left: 280, top: 200, right: 900, bottom: 700 };
  expect(letterSpot(button, [page, list], "corner")).toBeNull();
  expect(letterSpot({ ...button, left: 1360, right: 1460 }, [page], "corner")).toBeNull();
  expect(letterSpot({ ...button, bottom: 230 }, [page, list], "corner")).toEqual({ left: 289, top: 89 });
});
