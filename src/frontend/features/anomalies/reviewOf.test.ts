// CU-03 RF-AN-04 RF-US-29: who reviews an anomaly, by what the server says of its kind or «Resolver anomalías».
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { anomalies } from "./mocks/anomalies";
import { reviewOf } from "./reviewOf";

const [business] = anomalies;
if (!business) throw new Error("the mocks have anomalies");

describe("how an anomaly is reviewed (RF-AN-04)", () => {
  afterEach(() => (myPermissions.value = null));

  it("RF-AN-04: a business kind is reviewed with «Resolver anomalías»", () => {
    myPermissions.value = new Set(["anomalies.view", "anomalies.resolve"]);
    expect(reviewOf(business)).toBe("plain");
  });

  it("RF-AN-04: without it, the business kind is only seen", () => {
    myPermissions.value = new Set(["anomalies.view"]);
    expect(reviewOf(business)).toBe("none");
  });

  it("RF-US-29: a kind with an exclusive permission is reviewed confirming who acts, as the server says", () => {
    expect(reviewOf({ ...business, reviewMode: "confirm" })).toBe("confirm");
  });
});
