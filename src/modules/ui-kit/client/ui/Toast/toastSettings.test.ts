// ADR-0055 §2, RF-US-29: until the host says which failures the person cancelled, every failure is one.
import { describe, expect, it } from "vitest";
import { toastSettings } from "./toastSettings";

describe("toastSettings", () => {
  it("RF-US-29: without the host's rule, no failure counts as cancelled", () => {
    expect(toastSettings.isCancelled(new Error("cancelled"))).toBe(false);
  });
});
