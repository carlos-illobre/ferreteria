// How a return from Google ended, as the address says it (CU-01 steps 1–2, RF-US-29): only the known results count.
import { describe, expect, it } from "vitest";
import { googleConfirmResult, googleResult } from "./googleResult";

describe("googleResult", () => {
  it.each(["in", "denied", "limited", "failed"] as const)(
    "CU-01: ?google=%s is how signing in ended",
    (result) => {
      expect(googleResult({ google: result })).toBe(result);
    },
  );

  it.each([{}, { google: "" }, { google: "confirmed" }, { google: "IN" }, { other: "in" }])(
    "CU-01: %o is no result of signing in",
    (query) => {
      expect(googleResult(query)).toBeNull();
    },
  );
});

describe("googleConfirmResult", () => {
  it.each(["confirmed", "otherAccount", "notConfirmed"] as const)(
    "RF-US-29: ?google=%s is how confirming ended",
    (result) => {
      expect(googleConfirmResult({ google: result })).toBe(result);
    },
  );

  it.each([{}, { google: "in" }, { google: "toString" }, { google: "Confirmed" }])(
    "RF-US-29: %o is no result of confirming",
    (query) => {
      expect(googleConfirmResult(query)).toBeNull();
    },
  );
});
