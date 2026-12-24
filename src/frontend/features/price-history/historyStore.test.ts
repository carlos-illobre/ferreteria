// The store of Historial de precios (CU-04, RF-LP-07, P-12b; ADR-0046 «Stores del frontend»): the import open, its
// filters and search, another import's changes asked for when chosen, and what fails to load (RF-GE-01).
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { PriceChange } from "@shared/lists/types";
import * as api from "./api";
import { createHistory, shownChanges } from "./createHistory";
import { HistoryContext, type HistoryStore } from "./HistoryContext";
import { historyActions } from "./historyActions";
import { useHistory } from "./useHistory";
import { useOpenProduct } from "./components/useOpenProduct";
import { myPermissions } from "@domain/Access/myPermissions";

vi.mock("./mocks/api", { spy: true });
const navigate = vi.fn();
vi.mock("@lib/router/useNavigate", () => ({ useNavigate: () => navigate }));

// Only the open import's changes came with the screen, as the backend sends them.
// isAll: every import's changes, as the mocks have them.
const loaded = async ({
  wanted = "e12",
  isAll = false,
}: { wanted?: string; isAll?: boolean } = {}): Promise<HistoryStore> => {
  const data = await api.getHistoryData(wanted);
  const changes = isAll ? data.changes : { [wanted]: data.changes[wanted] as PriceChange[] };
  const history = createHistory({ ...data, changes }, wanted);
  return { ...history, ...historyActions(history) };
};
const codes = (store: HistoryStore): string[] => store.rows.value.map(({ code }) => code);

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the import open (RF-LP-07)", () => {
  it("RF-LP-07: the newest one, compared with the supplier's previous one; what rose first", async () => {
    const store = await loaded();
    expect([store.open.value?.id, store.previous.value?.id]).toEqual(["e12", "e11"]);
    expect(codes(store)).toEqual(["PZA AJ P6", "PZA UN 8", "SBD TR PR 100 E", "DST PH2 150", "3MELAIUH0464"]);
    expect(runHook(useHistory, (inner) => h(HistoryContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("RF-LP-07: opened from Planillas, the import asked for; with no import, none", async () => {
    expect((await loaded({ wanted: "g11" })).open.value?.id).toBe("g11");
    const none = createHistory({ imports: [], changes: {}, suppliers: [] }, null);
    expect([none.openId.value, none.rows.value]).toEqual([null, []]);
  });

  it("P-12b: each kind of change and a search, accents aside", async () => {
    const store = await loaded();
    store.pickKind("gone");
    expect(codes(store)).toEqual(["LLF 10"]);
    store.pickKind("up");
    store.query.value = "adhesivo";
    expect(codes(store)).toEqual(["SBD TR PR 100 E"]);
  });

  it("P-12b: an import changes thousands of prices; only the first ones are shown", async () => {
    const many: PriceChange[] = Array.from({ length: shownChanges + 5 }, (_, index) => ({
      name: "Clavo",
      code: `C${index}`,
      before: 10,
      now: 11,
    }));
    const history = createHistory(
      { imports: (await api.getHistoryData(null)).imports, changes: { e12: many }, suppliers: [] },
      null,
    );
    expect(history.rows.value).toHaveLength(shownChanges);
  });
});

describe("choosing another import (P-12b)", () => {
  it("RF-LP-07: its changes are asked for once, then kept", async () => {
    const store = await loaded();
    store.pickImport("e11");
    await vi.waitFor(() => expect(codes(store)).toEqual(["PZA AJ P6", "PZA UN 8"]));
    store.pickImport("e12");
    store.pickImport("e11");
    expect(api.listChanges).toHaveBeenCalledTimes(1);
  });

  it("RF-LP-08: a supplier keeps the open import if it is theirs, or opens their newest", async () => {
    const store = await loaded({ isAll: true });
    store.pickSupplier("ERPA");
    expect(store.open.value?.id).toBe("e12");
    store.pickSupplier("3GE");
    expect(store.open.value?.id).toBe("g12");
    store.pickSupplier("Abrasivos Cuyo");
    expect([store.shown.value, store.open.value]).toEqual([[], undefined]);
    expect(api.listChanges).not.toHaveBeenCalled();
  });

  it.each(["loadFailed", "sessionExpired", "offline"] as const)(
    "RF-GE-01: changes that cannot be loaded (%s) offer «Reintentar»",
    async (kind) => {
      vi.mocked(api.listChanges).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      store.pickImport("g12");
      await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudieron cargar los cambios"));
      expect(codes(store)).toEqual([]);
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(codes(store)).toEqual(["CBUN25CE", "CBUN15MA"]);
    },
  );
});

describe("a product's screen (RF-LP-08, RF-US-22)", () => {
  afterEach(() => {
    myPermissions.value = null;
  });

  it("RF-LP-08: a product of the catalog opens its screen; one without it does nothing", () => {
    const open = runHook(useOpenProduct);
    open({ name: "Llave", code: "PZA AJ P6", before: 1, now: 2, productId: "p3" })?.();
    expect(open({ name: "Pinza", code: "PZA UN 8", before: 1, now: 2 })).toBeNull();
    expect(navigate.mock.calls).toEqual([["/product/p3"]]);
  });

  it("RF-US-22: without seeing the products, no product opens", () => {
    myPermissions.value = new Set(["lists.import"]);
    const open = runHook(useOpenProduct);
    expect(open({ name: "Llave", code: "PZA AJ P6", before: 1, now: 2, productId: "p3" })).toBeNull();
  });
});
