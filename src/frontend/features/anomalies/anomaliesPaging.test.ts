// S5 SRV-10 (CU-03, RF-AN-01; ADR-0046 «Stores del frontend»): the list comes from the server a page at a time; the
// chips, the badge and «en la lista» count the whole set and follow what is marked reviewed here.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { byId, loaded } from "./anomaliesTestStore";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("the list in pages (S5 SRV-10)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("S5 SRV-10: the first page, then «Ver más antiguas»; the chips and «en la lista» count the whole set", async () => {
    vi.stubGlobal("location", { search: "?anomalies=many" });
    const store = await loaded();
    expect([
      store.items.value.length,
      store.listCount.value,
      store.next.value,
      openAnomalyCount.value,
    ]).toEqual([50, 81, "50", 16]);
    await store.loadMore();
    expect([store.items.value.length, store.next.value, store.items.value.at(-1)?.id]).toEqual([
      81,
      undefined,
      "old59",
    ]);
  });

  it("S5 SRV-10: a filter asks again from the first page; an answer that comes late is dropped", async () => {
    vi.stubGlobal("location", { search: "?anomalies=many" });
    const store = await loaded();
    const late = store.pickKind("parser");
    await store.pickKind("count");
    await late;
    expect(store.shown.value.map(({ kind }) => kind)).toEqual(["count", "count"]);
    expect([store.listCount.value, store.next.value]).toEqual([2, undefined]);
  });

  it("S5 SRV-10: one marked reviewed counts one less in its chip, in the badge and, without the reviewed ones, in the list", async () => {
    const store = await loaded(true);
    store.resolve(byId(store, "a1"), "main", "");
    expect([store.open.value.price, openAnomalyCount.value, store.listCount.value]).toEqual([0, 15, 15]);
    lastToast()?.onUndo?.();
    expect([store.open.value.price, openAnomalyCount.value, store.listCount.value]).toEqual([1, 16, 16]);
  });

  it("S5 SRV-10: one someone else already reviewed (the counts came after) never counts below zero", async () => {
    const store = await loaded();
    store.open.value = {};
    store.resolve(byId(store, "a1"), "main", "");
    expect(store.open.value.price).toBe(0);
  });
});
