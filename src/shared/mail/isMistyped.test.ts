// RF-US-34: one slip of the fingers, and nothing else, is a mistyped word.
import { describe, expect, it } from "vitest";
import { isMistyped } from "./isMistyped";

describe("isMistyped", () => {
  it.each([
    ["gmial", "two letters swapped"],
    ["gmal", "a letter missing"],
    ["gmai", "the last one missing"],
    ["gmmail", "a letter repeated"],
    ["gmaill", "the last one repeated"],
    ["gnail", "the key beside it"],
    ["gmzil", "the key below"],
    ["gjail", "the key above"],
  ])("RF-US-34: «%s» is «gmail» mistyped: %s", (typed) => {
    expect(isMistyped(typed, "gmail")).toBe(true);
  });

  it.each(["gmail", "", "grail", "gmall", "gemail", "gmails", "gmiall", "gma1l", "gm", "otra"])(
    "RF-US-34: «%s» is not «gmail» mistyped",
    (typed) => {
      expect(isMistyped(typed, "gmail")).toBe(false);
    },
  );
});
