// The store of Planillas (CU-04; ADR-0046 «Stores del frontend»): what it shows and an import with its steps, the
// files no parser takes and what fails to import (RF-GE-02).
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { ImportAnswer, ListsData, SupplierList } from "@shared/lists/types";
import * as api from "./api";
import { sideOf } from "./createLists";
import { isListUnread } from "./isListUnread";
import { ListsContext } from "./ListsContext";
import { listStageNote } from "./listStage";
import { data, failures, file, loaded, openAnomalies, pending, question } from "./listsTestStore";
import { useLists } from "./useLists";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("what Planillas shows (CU-04 P-12)", () => {
  it("CU-04: the lists in force and their products, all together; the last import on the side", async () => {
    const store = await loaded();
    expect(store.productCount.value).toBe(729 + 2167 + 4109);
    expect(store.side.value).toBe("summary");
    expect(runHook(useLists, (inner) => h(ListsContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("CU-04: nothing imported yet, or a supplier's first list (nothing to compare with)", async () => {
    const each = await data();
    const last = each.lastImport as NonNullable<ListsData["lastImport"]>;
    expect(sideOf({ ...each, lastImport: null })).toBe("empty");
    expect(sideOf({ ...each, lastImport: { ...last, averageChange: null } })).toBe("first");
  });

  it("RF-LP-02 RF-LP-04: a file no parser took is not a list yet; under its state, how its parser goes", async () => {
    const [, current] = (await data()).lists as [SupplierList, SupplierList];
    const asked = (state: "waiting" | "notRecognized" | "imported"): SupplierList =>
      pending({ parserRequest: { on: "11/12", state } });
    expect([pending({}), pending({ state: "rejected" }), current].map(isListUnread)).toEqual([
      true,
      true,
      false,
    ]);
    expect([current, asked("waiting"), asked("notRecognized"), asked("imported")].map(listStageNote)).toEqual(
      [null, "el 11/12", "El lector nuevo no la reconoce", "Con el lector nuevo"],
    );
  });
});

describe("importing a file (CU-04 steps 2–5)", () => {
  it("RF-LP-01: the steps light up once the answer is in; then the lists change and a toast says what changed", async () => {
    const store = await loaded();
    store.startImport(file);
    expect([store.importStep.value, store.isImportShown.value]).toEqual([0, true]);
    await vi.advanceTimersByTimeAsync(120 + 650 * 2);
    expect(store.importStep.value).toBe(3);
    expect(store.importing.value).toEqual({ file: "Lista 3GE diciembre.xlsx", productCount: 2180 });
    store.isImportShown.value = false;
    store.startImport(file);
    expect(store.isImportShown.value).toBe(true);
    expect(api.importSheet).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(650 + 700);
    expect([store.importStep.value, store.isImportShown.value]).toEqual([null, false]);
    expect(lastToast()).toMatchObject({
      isOk: true,
      text: "Se importó 3GE · 2.180 productos, 1.204 cambios de precio",
    });
  });

  it("CU-04: a supplier's first list says its products are new and the side says «Primera importación»", async () => {
    const each = await data();
    const first = {
      ...(each.lastImport as NonNullable<ListsData["lastImport"]>),
      supplier: "3GE",
      averageChange: null,
    };
    const answer: ImportAnswer = {
      kind: "imported",
      data: { ...each, lastImport: first },
      list: each.lists[1] as SupplierList,
      changedCount: 0,
    };
    vi.mocked(api.importSheet).mockResolvedValueOnce(answer);
    const store = await loaded();
    store.startImport(file);
    await vi.advanceTimersByTimeAsync(5000);
    expect(store.side.value).toBe("first");
    expect(lastToast()?.text).toBe("Se importó 3GE · 2.167 productos nuevos");
  });

  it("RF-LP-02: a file no parser knows is kept; the lists show it and the toast offers Anomalías", async () => {
    const each = await data();
    const list = pending({});
    vi.mocked(api.importSheet).mockResolvedValueOnce({
      kind: "unread",
      data: { ...each, lists: [list] },
      list,
    });
    const store = await loaded();
    store.startImport(file);
    await vi.advanceTimersByTimeAsync(0);
    expect([store.isImportShown.value, store.lists.value]).toEqual([false, [list]]);
    expect(lastToast()).toMatchObject({ text: "Avisado en Anomalías: desde ahí se pide el lector nuevo" });
    lastToast()?.action?.onClick();
    expect(openAnomalies).toHaveBeenCalled();
  });

  it("RF-LP-06: a parser that does not know the VAT asks, marked with the previous answer", async () => {
    vi.mocked(api.importSheet).mockResolvedValueOnce({
      kind: "vat",
      question: { ...question, previousHasVat: true },
    });
    const store = await loaded();
    store.startImport(file);
    await vi.advanceTimersByTimeAsync(0);
    expect([store.side.value, store.hasVat.value, store.isImportShown.value]).toEqual(["vat", true, false]);
    expect(store.vatQuestion.value?.file).toBe("IXNOVA lista 49.xlsx");
  });

  it.each(failures)(
    "RF-GE-02: a file that cannot be imported (%s) leaves the screen as it was; «Reintentar» imports it",
    async (kind) => {
      vi.mocked(api.importSheet)
        .mockRejectedValueOnce(httpFailure(kind))
        .mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      const before = store.lists.value;
      store.startImport(file);
      await vi.advanceTimersByTimeAsync(0);
      expect([store.isImportShown.value, store.importStep.value, store.lists.value]).toEqual([
        false,
        null,
        before,
      ]);
      expect(lastToast()).toMatchObject({ text: "No se pudo importar la planilla" });
      expect(await lastToast()?.failure?.onRetry()).toBe(false);
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(api.importSheet).toHaveBeenLastCalledWith(file, expect.any(String));
    },
  );
});
