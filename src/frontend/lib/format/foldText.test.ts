// Search ignores case and accents (CU-06: «acetica» finds «acética»).
import { describe, expect, it } from "vitest";
import { foldText } from "./foldText";

describe("foldText", () => {
  it.each<[string, string]>([
    ["Acética", "acetica"],
    ["LLAVE Ñandú", "llave nandu"],
    ["", ""],
  ])("CU-06: %s → %s", (text, folded) => {
    expect(foldText(text)).toBe(folded);
  });
});
