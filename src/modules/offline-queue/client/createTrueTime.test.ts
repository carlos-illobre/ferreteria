// ADR-0060 §6 (RF-SC-18): the server's time, worked out without asking it.
import { describe, expect, it } from "vitest";
import { createTrueTime, type TrueTime } from "./createTrueTime";
import type { TabValue } from "./keyKeeper";
import { tabValue } from "./queueFixtures";

const minute = 60_000;
const server = new Date("2026-12-28T13:40:00.000Z");

// A device whose clock is 3 hours behind the server.
const device = () => {
  const state = { clock: server.getTime() - 180 * minute, watch: 500 };
  const kept = tabValue();
  const page = (tab: TabValue = kept): TrueTime =>
    createTrueTime({ clock: () => state.clock, stopwatch: () => state.watch, kept: tab });
  const pass = (ms: number): void => {
    state.clock += ms;
    state.watch += ms;
  };
  return { state, page, pass };
};

describe("within a page", () => {
  it("is the last answer's plus what passed, whatever the device's clock says", () => {
    const { page, pass } = device();
    const time = page();
    time.heard(server);
    pass(75 * minute);
    expect(time.now()).toEqual({
      time: "2026-12-28T14:55:00.000Z",
      isSure: true,
      clock: "2026-12-28T11:55:00.000Z",
    });
    expect(time.sinceHeard()).toBe(75 * minute);
  });

  it("a clock changed in the middle does not move it, but it is no longer sure", () => {
    const { state, page, pass } = device();
    const time = page();
    time.heard(server);
    pass(10 * minute);
    state.clock += 24 * 60 * minute;
    expect(time.now()).toMatchObject({ time: "2026-12-28T13:50:00.000Z", isSure: false });
    time.heard(new Date(server.getTime() + 10 * minute));
    expect(time.now().isSure).toBe(true);
  });

  it("without any answer yet, it is the device's, not sure", () => {
    const { page } = device();
    const time = page();
    time.mark();
    expect(time.now()).toEqual({
      time: "2026-12-28T10:40:00.000Z",
      isSure: false,
      clock: "2026-12-28T10:40:00.000Z",
    });
    expect(time.sinceHeard()).toBe(Infinity);
  });
});

describe("after a reload (RF-SC-09)", () => {
  // The next page: its stopwatch starts again.
  const reload = (made: ReturnType<typeof device>, awayMs: number): TrueTime => {
    made.state.clock += awayMs;
    made.state.watch = 0;
    return made.page();
  };

  it("goes on from the mark, and remembers when the server last answered", () => {
    const made = device();
    const time = made.page();
    time.heard(server);
    made.pass(60 * minute);
    time.mark();
    const next = reload(made, 3000);
    made.pass(minute);
    expect(next.now()).toMatchObject({ time: "2026-12-28T14:41:03.000Z", isSure: true });
    expect(next.sinceHeard()).toBe(61 * minute + 3000);
  });

  it("a clock put back, or a long time away, leaves it not sure, and it never goes back", () => {
    for (const [away, time] of [
      [-60 * minute, "2026-12-28T13:40:00.000Z"],
      [30 * minute, "2026-12-28T14:10:00.000Z"],
    ] as const) {
      const made = device();
      made.page().heard(server);
      expect(reload(made, away).now()).toMatchObject({ time, isSure: false });
    }
  });

  it("once not sure, another reload does not make it sure", () => {
    const made = device();
    made.page().heard(server);
    reload(made, 30 * minute).mark();
    expect(reload(made, 1000).now().isSure).toBe(false);
  });
});

it.each(["{no", '{"server":1}', '{"server":null,"isSure":true,"clock":1,"heard":1}'])(
  "D6: a mark that is not one (%s) counts as none",
  (mark) => {
    const { page } = device();
    const kept = tabValue();
    kept.write(mark);
    expect(page(kept).sinceHeard()).toBe(Infinity);
    expect(page(kept).now().isSure).toBe(false);
  },
);
