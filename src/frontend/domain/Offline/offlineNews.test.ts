// RF-SC-14 RF-SC-34 (CU-25): what was sent is told once, and only what waited.
import { beforeEach, describe, expect, it } from "vitest";
import type { Sent } from "@modules/offline-queue/client/createSender";
import { offlineNews } from "./offlineNews";

const sent = (rest: Partial<Sent> = {}): Sent => ({
  ...{
    recorded: [],
    review: [],
    unreadable: 0,
    hasOthers: false,
    isRefused: false,
    isCut: false,
    hasMore: false,
  },
  ...rest,
});
const done = (saleId: string, total = 100, doneAt = "2026-12-16T15:00:00.000Z") => ({
  saleId,
  total,
  doneAt,
});
const toldAfter = (...rounds: Partial<Sent>[]) => {
  for (const round of rounds) offlineNews.heard(sent(round));
  return offlineNews.told.value;
};

beforeEach(() => offlineNews.forget());

describe("what is told", () => {
  it("a sale made with internet goes in silence", () => {
    offlineNews.goes(1, 1);
    expect(offlineNews.sending.value).toBeNull();
    expect(toldAfter({ recorded: [done("a")] })).toBeNull();
  });

  it("RF-SC-14: after a cut, all of them together, each one once, also in several rounds", () => {
    const told = toldAfter(
      { recorded: [done("a")], isCut: true },
      { recorded: [done("a"), null, done("b", 50)] },
    );
    expect(told).toEqual({ sales: 2, total: 150, review: 0, isBack: true, day: "2026-12-16" });
  });

  it("RF-SC-14: the same round, asked for by several, is told once", () => {
    offlineNews.owe();
    const round = sent({ recorded: [done("a")] });
    offlineNews.heard(round);
    offlineNews.seen();
    offlineNews.heard(round);
    expect(offlineNews.told.value).toBeNull();
    expect(toldAfter({ recorded: [done("b")] })).toBeNull();
  });

  it("RF-SC-34: what waited since before, with its day; none when they are of several", () => {
    offlineNews.owe();
    const yesterday = done("a", 100, "2026-12-16T02:00:00.000Z");
    expect(toldAfter({ recorded: [yesterday] })).toMatchObject({ isBack: false, day: "2026-12-15" });
    offlineNews.owe();
    expect(toldAfter({ recorded: [yesterday, done("b")] })).toMatchObject({ sales: 2, day: null });
  });

  it("RF-SC-14: the internet back while the last one can still be undone: that one is told too, once it goes", () => {
    offlineNews.owe(true);
    expect(toldAfter({ recorded: [done("a")], hasMore: true })).toMatchObject({ sales: 1, isBack: true });
    expect(toldAfter({ recorded: [done("b", 50)] })).toMatchObject({ sales: 1, total: 50, isBack: true });
    offlineNews.seen();
    expect(toldAfter({ recorded: [done("c")] })).toBeNull();
  });

  it("RF-SC-14: one for review is told, whatever happened before", () => {
    expect(toldAfter({ review: [{}], recorded: [done("a")] })).toMatchObject({
      sales: 0,
      total: 0,
      review: 1,
    });
  });
});

it("RF-SC-14: «Mandando 2 de 3», never more than there were", () => {
  toldAfter({ isCut: true });
  offlineNews.goes(2, 3);
  expect(offlineNews.sending.value).toEqual({ at: 2, of: 3, isBack: true });
  offlineNews.goes(4, 3);
  expect(offlineNews.sending.value).toMatchObject({ at: 3 });
  offlineNews.heard(sent({ hasOthers: true, isRefused: true }));
  expect(offlineNews.sending.value).toBeNull();
  expect([offlineNews.hasOthers.value, offlineNews.isRefused.value]).toEqual([true, true]);
});
