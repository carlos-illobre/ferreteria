// ADR-0022 §4: the search text of a product, the same for the server and the device.
import { expect, it } from "vitest";
import { foldSearchText } from "./foldSearchText";

it("ADR-0022 §4: lower case and without accents", () => {
  expect(foldSearchText("Silicona ACÉTICA Ñandú")).toBe("silicona acetica nandu");
});
