// RF-EM-04: the picture comes in growing from the small one that was pressed.
import { expect, it } from "vitest";
import { growFrom } from "./growFrom";

it("RF-EM-04: it starts over the small one, as wide as it", () => {
  const start = growFrom({ left: 450, top: 420, width: 130 }, { left: 150, top: 120, width: 1040 });
  expect(start).toBe("translate(300px, 300px) scale(0.125)");
});
