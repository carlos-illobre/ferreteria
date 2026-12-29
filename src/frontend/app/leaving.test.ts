// RF-GE-05 CU-01 (S11 NEW-7, NEW-18): «Salir» sends what is on its way and leaves; what is not saved is asked about, one by
// one: sent again or discarded only if the person says so, and with nothing left it leaves by itself; staying, or leaving
// without it, is their choice.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  askToLeave,
  discardItem,
  leaveWithout,
  leaving,
  retryItem,
  stay,
  type Collect,
  type UnsavedItem,
} from "./leaving";

const sale: UnsavedItem = {
  ...{ id: "1", tab: "a", kind: "sale", state: "failed" },
  text: "No se pudo guardar el cobro de $ 95.000",
};
const count: UnsavedItem = { id: "2", tab: "b", state: "unsure", text: "No se pudo guardar el conteo" };
const waiting: UnsavedItem = { ...count, state: "waiting" };
const collect = vi.fn<Collect>();
const later = (items: UnsavedItem[], ms = 2000): Promise<UnsavedItem[]> =>
  new Promise((resolve) => setTimeout(resolve, ms, items));

// What askToLeave answered, once it did.
const asked = (): { isLeaving: boolean | null } => {
  const answer: { isLeaving: boolean | null } = { isLeaving: null };
  void askToLeave(collect).then((isLeaving) => (answer.isLeaving = isLeaving));
  return answer;
};
const pass = (ms: number): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);
const shown = (): UnsavedItem[] | undefined => leaving.value?.items;

beforeEach(() => vi.useFakeTimers());
afterEach(async () => {
  stay();
  await pass(10_000);
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("askToLeave", () => {
  it("S11 NEW-7: nothing to save, or saved at once: leaves without a window", async () => {
    collect.mockResolvedValue([]);
    const answer = asked();
    await pass(0);
    expect([answer.isLeaving, leaving.value]).toEqual([true, null]);
    await pass(1000);
    expect(leaving.value).toBeNull();
  });

  it("S11 NEW-7: a slow save says so meanwhile, and leaves by itself", async () => {
    collect.mockImplementation(() => later([]));
    const answer = asked();
    await pass(500);
    expect([answer.isLeaving, shown()]).toEqual([null, []]);
    await pass(1500);
    expect([answer.isLeaving, leaving.value]).toEqual([true, null]);
  });

  it("S11 NEW-18: what had failed is only shown: nothing is sent until the person says so, one by one", async () => {
    collect.mockResolvedValueOnce([sale, count]);
    const answer = asked();
    await pass(10_000);
    expect([shown(), collect.mock.calls]).toEqual([[sale, count], [[undefined]]]);
    collect.mockImplementationOnce(() => later([sale, count]));
    retryItem(sale);
    // At once on the screen.
    expect(shown()).toEqual([{ ...sale, state: "waiting" }, count]);
    await pass(2000);
    expect([shown(), leaving.value?.retried]).toEqual([[sale, count], new Set(["1"])]);
    collect.mockImplementationOnce(() => later([sale]));
    discardItem(count);
    expect(shown()).toEqual([sale]);
    await pass(2000);
    collect.mockResolvedValueOnce([]);
    retryItem(sale);
    await pass(0);
    expect([answer.isLeaving, leaving.value]).toEqual([true, null]);
    expect(collect.mock.calls.slice(1)).toEqual([
      [{ id: "1", tab: "a", isRetry: true }],
      [{ id: "2", tab: "b", isRetry: false }],
      [{ id: "1", tab: "a", isRetry: true }],
    ]);
  });

  it("S11 NEW-20: while one waits for the server it says so, and once it answers it leaves by itself", async () => {
    collect
      .mockResolvedValueOnce([waiting])
      .mockImplementationOnce(() => later([waiting]))
      .mockImplementationOnce(() => later([]));
    const answer = asked();
    await pass(3000);
    expect([answer.isLeaving, shown()]).toEqual([null, [waiting]]);
    await pass(1000);
    expect(answer.isLeaving).toBe(true);
  });

  it("S11 NEW-18: an answer from before what the person said does not bring it back", async () => {
    collect.mockResolvedValueOnce([sale, waiting]).mockImplementationOnce(() => later([sale, waiting]));
    asked();
    await pass(0);
    collect.mockImplementationOnce(() => later([waiting], 5000));
    discardItem(sale);
    await pass(3000);
    expect(shown()).toEqual([waiting]);
  });

  it.each([
    [stay, false],
    [leaveWithout, true],
  ])(
    "S11 NEW-7: the person chooses (%#), also while one is sent; what arrives later changes nothing",
    async (choose, isLeaving) => {
      collect.mockResolvedValueOnce([sale]);
      const answer = asked();
      await pass(0);
      collect.mockImplementationOnce(() => later([sale]));
      retryItem(sale);
      choose();
      await pass(0);
      expect([answer.isLeaving, leaving.value]).toEqual([isLeaving, null]);
      await pass(5000);
      expect(leaving.value).toBeNull();
    },
  );

  it("CU-01: «Salir» tapped twice is one; without a window there is nothing to send or discard", async () => {
    collect.mockResolvedValue([sale]);
    asked();
    asked();
    await pass(0);
    expect(collect).toHaveBeenCalledTimes(1);
    stay();
    retryItem(sale);
    expect([leaving.value, collect.mock.calls.length]).toEqual([null, 1]);
  });
});
