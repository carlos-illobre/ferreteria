// RF-AN-07: the screen-error reports are counted per session and per hour, in memory and without timers.
import { describe, expect, it } from "vitest";
import { at } from "./anomaliesFixtures";
import { createReportLimiter, dayMs, hourMs } from "./reportLimiter";

describe("createReportLimiter", () => {
  it("RF-AN-07: counts each session in its hour; a new hour starts again", () => {
    const limiter = createReportLimiter();
    expect([
      limiter.take("s1", at("10:00")),
      limiter.take("s1", at("10:59")),
      limiter.take("s2", at("10:30")),
      limiter.take("s1", at("11:00")),
      limiter.take("s2", at("11:01")),
    ]).toEqual([1, 2, 1, 1, 1]);
  });

  it.each([
    ["an hour", hourMs],
    ["a day", dayMs],
  ])(
    "S11 SRV-5: by %s, a clock that jumped ahead and came back starts again, not once it catches up",
    (_, windowMs) => {
      const limiter = createReportLimiter(windowMs);
      const now = at("10:00");
      const later = (windows: number): Date => new Date(now.getTime() + windows * windowMs);
      limiter.take("s1", now);
      limiter.take("s1", later(1000));
      expect([0, 0, 1, 1, 2].map((windows) => limiter.take("s1", later(windows)))).toEqual([1, 2, 1, 2, 1]);
    },
  );
});
