// RF-AU-19 RF-GE-01 (S4 UI-10): what the list shows always matches what its filters say. A filter whose page does not
// come goes back to the one before, and «Reintentar» applies it; a new request takes away the notice of the one
// before, so a «Reintentar» never adds a page asked with other filters.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { ActivityItem } from "@shared/audit/types";
import * as api from "./mocks/api";
import { activityActions } from "./activityActions";
import { createActivity, noActivityFilters } from "./createActivity";

vi.mock("./mocks/api", { spy: true });

const item = (id: string, seq: number, outcome: ActivityItem["outcome"] = "done"): ActivityItem => ({
  ...{ id, seq, at: "2026-12-11T12:00:00Z", userId: "u1", type: "count.saved", outcome },
  ...{ outcomeCode: null, counts: {}, targets: [], shown: [], when: "Hoy, 09:00", day: "Hoy" },
  who: { id: "u1", name: "Usuario de prueba", email: "usuario1@ejemplo.com" },
});

const storeOf = (items: ActivityItem[], hasMore = false) => {
  const store = createActivity({ items, hasMore }, { today: "2026-12-11", people: [], targets: [] });
  return { ...store, ...activityActions(store) };
};
const ids = (store: ReturnType<typeof storeOf>): string[] => store.items.value.map(({ id }) => id);

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  toastList.value = [];
});

describe("what fails in Actividad", () => {
  it("S4 UI-10: a filter whose page does not come goes back to the one before; «Reintentar» applies it", async () => {
    const store = storeOf([item("a", 9), item("b", 8)]);
    vi.mocked(api.listActivity)
      .mockRejectedValueOnce(httpFailure("offline"))
      .mockResolvedValueOnce({ items: [item("r", 7, "rejected")], hasMore: false });
    await store.filter({ outcome: "rejected" });
    expect([store.filters.value, ids(store)]).toEqual([noActivityFilters, ["a", "b"]]);
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect([store.filters.value.outcome, ids(store)]).toEqual(["rejected", ["r"]]);
  });

  it("S4 UI-10: another request takes the notice of the one that failed: no page of other filters is ever added", async () => {
    const store = storeOf([item("a", 9)], true);
    vi.mocked(api.listActivity)
      .mockRejectedValueOnce(httpFailure("offline"))
      .mockResolvedValueOnce({ items: [item("p", 6)], hasMore: false });
    await store.loadMore();
    expect(lastToast()?.text).toBe("No se pudo cargar la actividad");
    await store.filter({ doneBy: "u2" });
    expect([toastList.value, ids(store)]).toEqual([[], ["p"]]);
  });
});
