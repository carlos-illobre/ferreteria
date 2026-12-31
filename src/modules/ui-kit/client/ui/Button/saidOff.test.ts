// RF-GE-14: a button that is off says why, to whoever sees it and to whoever hears it.
import { expect, it } from "vitest";
import { saidOff } from "./saidOff";

it("RF-GE-14: off, with why in its tip and read aloud", () => {
  const why = "El pedido no tiene productos.";
  expect(saidOff(why)).toEqual({ "aria-disabled": "true", "aria-description": why, "data-tip": why });
});
