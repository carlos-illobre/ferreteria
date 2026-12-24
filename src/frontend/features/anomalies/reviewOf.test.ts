// CU-03 RF-AN-04 RF-US-29: how an anomaly is reviewed, by what the server says of its kind for the person.
import { describe, expect, it } from "vitest";
import { anomalies } from "./mocks/anomalies";
import { reviewOf } from "./reviewOf";

const [business] = anomalies;
if (!business) throw new Error("the mocks have anomalies");

describe("how an anomaly is reviewed (RF-AN-04)", () => {
  it("RF-AN-04: as always, when the server says nothing else", () => {
    expect(reviewOf(business)).toBe("plain");
  });

  it("RF-AN-04: only seen, without its kind's permission to review", () => {
    expect(reviewOf({ ...business, reviewMode: "none" })).toBe("none");
  });

  it("RF-US-29: a kind with an exclusive permission, confirming who acts", () => {
    expect(reviewOf({ ...business, reviewMode: "confirm" })).toBe("confirm");
  });
});
