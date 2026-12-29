// ADR-0055 §2, RF-US-29: until the host says which failures the person cancelled, every failure is one.
import { describe, expect, it } from "vitest";
import { toastSettings } from "./toastSettings";

describe("toastSettings", () => {
  it("RF-US-29: without the host's rule, no failure counts as cancelled", () => {
    expect(toastSettings.isCancelled(new Error("cancelled"))).toBe(false);
  });

  it("RF-GE-05: without the host's word, what failed can be sent again anywhere", () => {
    expect(toastSettings.reachOf(new Error("x"))).toBe("refused");
    expect([toastSettings.canRetry(), toastSettings.showsFailures()]).toEqual([true, true]);
  });

  it("S11 NEW-20: without the host's words, a notice says what it was given", () => {
    expect(toastSettings.unsureText({ text: "No se pudo guardar" })).toBe("No se pudo guardar");
  });
});
