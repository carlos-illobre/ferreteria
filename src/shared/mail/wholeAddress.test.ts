// RF-US-34: «@gmail.com» is not typed by hand.
import { describe, expect, it } from "vitest";
import { wholeAddress } from "./wholeAddress";

describe("wholeAddress", () => {
  it.each([
    ["usuario1", "usuario1@gmail.com"],
    [" usuario1 ", "usuario1@gmail.com"],
    ["usuario1@gmail.com", "usuario1@gmail.com"],
    [" usuario1@ejemplo.com ", "usuario1@ejemplo.com"],
    ["usuario1@", "usuario1@"],
    ["", ""],
    ["  ", ""],
  ])("RF-US-34: «%s» means «%s»", (typed, address) => {
    expect(wholeAddress(typed)).toBe(address);
  });
});
