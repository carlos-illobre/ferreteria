// The notice of the suggested products added to an order (RF-IN-07), in Spanish singular and plural.
import { describe, expect, it } from "vitest";
import { addedSuggested } from "./addedSuggested";

describe("the suggested products added (RF-IN-07)", () => {
  it.each([
    [1, "Se sumó 1 sugerido"],
    [4, "Se sumaron 4 sugeridos"],
  ])("RF-IN-07: %i: «%s»", (count, text) => {
    expect(addedSuggested(count)).toBe(text);
  });
});
