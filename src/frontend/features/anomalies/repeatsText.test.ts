// CU-03 RF-AN-06: an anomaly that repeats says how many times and when the last one was.
import { describe, expect, it } from "vitest";
import { repeatsText } from "./repeatsText";

describe("how many times it happened (RF-AN-06)", () => {
  it("RF-AN-06: the open anomaly says the times and the last one", () => {
    expect(repeatsText({ times: 12, last: "hoy 10:05" })).toBe("12 veces · la última, hoy 10:05");
  });

  it("RF-AN-06: the list, shorter", () => {
    expect(repeatsText({ times: 12, last: "hoy 10:05" }, true)).toBe("12 veces · hoy 10:05");
  });
});
