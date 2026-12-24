// RF-AU-19 (CU-21): Actividad filters by asking the server again and adds older pages with «Ver más»; an answer
// that arrives after a newer request does not replace it.
import { h } from "preact";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import * as api from "./mocks/api";
import { activityActions } from "./activityActions";
import type { ActivityItem } from "@shared/audit/types";
import { AuditContext } from "./AuditContext";
import { createActivity, noActivityFilters } from "./createActivity";
import { useActivity } from "./useActivity";

vi.mock("./mocks/api", { spy: true });

const item = (id: string, seq: number): ActivityItem => ({
  ...{ id, seq, at: "2026-12-11T12:00:00Z", userId: "u1", type: "count.saved", outcome: "done" },
  ...{ outcomeCode: null, counts: {}, targets: [], shown: [], when: "Hoy, 09:00", day: "Hoy" },
  who: { id: "u1", name: "Usuario de prueba", email: "usuario1@ejemplo.com" },
});

const storeOf = (items: ActivityItem[], hasMore = false) => {
  const store = createActivity({ items, hasMore }, { today: "2026-12-11", people: [], targets: [] });
  return { ...store, ...activityActions(store) };
};

beforeEach(() => vi.clearAllMocks());

describe("activity store", () => {
  it("RF-AU-19: abre la más nueva y cuenta los filtros puestos, sin el resultado", async () => {
    const store = storeOf([item("a", 9), item("b", 8)]);
    expect(store.opened.value?.id).toBe("a");
    vi.mocked(api.listActivity).mockResolvedValueOnce({ items: [item("b", 8)], hasMore: false });
    await store.filter({ doneBy: "u2", dates: "week", outcome: "rejected" });
    expect(api.listActivity).toHaveBeenCalledWith(
      { ...noActivityFilters, doneBy: "u2", dates: "week", outcome: "rejected" },
      "2026-12-11",
      undefined,
    );
    expect([store.items.value.map(({ id }) => id), store.setCount.value, store.isLoading.value]).toEqual([
      ["b"],
      2,
      false,
    ]);
    expect(store.opened.value?.id).toBe("b");
  });

  it("RF-AU-19: «Ver más» suma la página siguiente, desde la última que se ve", async () => {
    const store = storeOf([item("a", 9)], true);
    vi.mocked(api.listActivity).mockResolvedValueOnce({ items: [item("c", 5)], hasMore: false });
    await store.loadMore();
    expect(api.listActivity).toHaveBeenCalledWith(noActivityFilters, "2026-12-11", 9);
    expect([store.items.value.map(({ id }) => id), store.hasMore.value]).toEqual([["a", "c"], false]);
  });

  it("RF-AU-19: una respuesta vieja no pisa la nueva; «Quitar filtros» vuelve a todo", async () => {
    const store = storeOf([item("a", 9)]);
    let answerOld = (): void => undefined;
    vi.mocked(api.listActivity)
      .mockReturnValueOnce(
        new Promise((resolve) => (answerOld = () => resolve({ items: [item("old", 1)], hasMore: false }))),
      )
      .mockResolvedValueOnce({ items: [item("new", 2)], hasMore: false });
    const first = store.filter({ group: "Roles" });
    await store.clearFilters();
    answerOld();
    await first;
    expect([store.items.value.map(({ id }) => id), store.filters.value]).toEqual([
      ["new"],
      noActivityFilters,
    ]);
  });

  it("RF-AU-19: sin entradas no hay ninguna abierta", () => {
    expect(storeOf([]).opened.value).toBeNull();
  });

  it("P-21: sin filtros no cuenta ninguno, y cada pieza de la pantalla lee el mismo store", () => {
    const store = storeOf([item("a", 9)]);
    expect(store.setCount.value).toBe(0);
    expect(runHook(useActivity, (inner) => h(AuditContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("P-21: the screen opens with the first page and what the filters offer, in one request", async () => {
    const opened = await api.openActivity();
    expect([opened.items.length > 0, opened.choices.today]).toEqual([true, "2026-12-11"]);
  });

  it.each(["loadFailed", "sessionExpired", "offline"] as const)(
    "RF-GE-01: a page that does not come (%s) keeps what is shown; «Reintentar» asks again",
    async (kind) => {
      const store = storeOf([item("a", 9)], true);
      vi.mocked(api.listActivity)
        .mockRejectedValueOnce(httpFailure(kind))
        .mockResolvedValueOnce({ items: [item("c", 5)], hasMore: false });
      await store.loadMore();
      expect([store.items.value.map(({ id }) => id), store.isLoading.value]).toEqual([["a"], false]);
      expect(lastToast()?.text).toBe("No se pudo cargar la actividad");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(store.items.value.map(({ id }) => id)).toEqual(["a", "c"]);
    },
  );
});
