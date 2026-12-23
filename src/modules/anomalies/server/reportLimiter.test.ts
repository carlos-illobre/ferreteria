// RF-AN-07: the screen-error reports are counted per session and per hour, in memory and without timers.
import { describe, expect, it } from "vitest";
import { at } from "./anomaliesFixtures";
import { createReportLimiter } from "./reportLimiter";

describe("createReportLimiter", () => {
  it("RF-AN-07: counts each session in its hour; a new hour starts again", () => {
    const limiter = createReportLimiter();
    expect([
      limiter.take("s1", at("10:00")),
      limiter.take("s1", at("10:59")),
      limiter.take("s2", at("10:30")),
      limiter.take("s1", at("11:00")),
      // A request that read the clock a moment earlier counts in the current hour.
      limiter.take("s1", at("10:59")),
      limiter.take("s2", at("11:01")),
    ]).toEqual([1, 2, 1, 1, 2, 1]);
  });
});
