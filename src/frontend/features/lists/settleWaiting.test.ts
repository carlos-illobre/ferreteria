// A sheet that leaves doubts, in Planillas (CU-04, RF-LP-20, ADR-0067 §5 §6; ADR-0046 «Stores del frontend»): what it says, «Importar
// igual», «No importar» and what fails (RF-GE-02); and the sheet in force again.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SupplierList } from "@shared/lists/types";
import * as api from "./api";
import { listStageNote, listStageOf } from "./listStage";
import type { ListsStore } from "./ListsContext";
import { data, file, loaded, openAnomalies, pending } from "./listsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const wait = { supplier: "ERPA", doubts: ["Bajan 9 de los 10 precios que cambian."] };
const waiting = pending({ wait });

// Planillas with that sheet waiting, as an upload leaves it.
const uploaded = async (): Promise<ListsStore> => {
  const all = { ...(await data()), lists: [waiting] };
  vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "unread", data: all, list: waiting });
  const store = await loaded();
  store.startImport(file);
  await vi.waitFor(() => expect(store.side.value).toBe("wait"));
  return store;
};

describe("a sheet that leaves doubts (RF-LP-20)", () => {
  it("RF-LP-20: the side asks about it, and the notice says why, with nothing to see in Anomalías", async () => {
    const store = await uploaded();
    expect(store.waiting.value).toBe(waiting);
    expect(listStageOf(waiting)).toBe("unsure");
    expect(lastToast()?.text).toBe(
      "Se pudo leer, pero hay algo para confirmar. Bajan 9 de los 10 precios que cambian.",
    );
    expect(lastToast()?.action).toBeUndefined();
    expect((await loaded()).waiting.value).toBeNull();
  });

  it("RF-LP-20: «Importar igual» imports it", async () => {
    const store = await uploaded();
    store.importWaiting();
    await vi.waitFor(() =>
      expect(lastToast()?.text).toBe("Se importó 3GE · 2.180 productos, 1 cambio de precio"),
    );
    expect(api.importWaiting).toHaveBeenCalledWith(waiting, expect.any(String));
    expect(store.side.value).toBe("summary");
  });

  it("RF-LP-20: with another doubt since, it asks again", async () => {
    const store = await uploaded();
    const again = pending({ wait: { ...wait, doubts: ["Otra"] } });
    const all = { ...(await data()), lists: [again] };
    vi.mocked(api.importWaiting).mockResolvedValueOnce({ kind: "unread", data: all, list: again });
    store.importWaiting();
    await vi.waitFor(() => expect(store.waiting.value).toBe(again));
  });

  it("RF-LP-20: «No importar» takes it away", async () => {
    const store = await uploaded();
    store.discardWaiting();
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se importó «precios.xlsx»"));
    expect(store.waiting.value).toBeNull();
  });

  it("RF-GE-02: what fails leaves it waiting, and «Reintentar» does it", async () => {
    const store = await uploaded();
    vi.mocked(api.discardWaiting).mockRejectedValueOnce(httpFailure("saveFailed"));
    store.discardWaiting();
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo sacar la planilla"));
    expect(store.waiting.value).toBe(waiting);
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(store.waiting.value).toBeNull();
  });

  it("RF-LP-20: the sheet in force again says it is already imported", async () => {
    const all = await data();
    const [list] = all.lists as [SupplierList];
    vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "unread", isSame: true, data: all, list });
    (await loaded()).startImport(file);
    await vi.waitFor(() =>
      expect(lastToast()?.text).toBe(`La planilla de ${list.supplier} ya está importada`),
    );
    expect(openAnomalies).not.toHaveBeenCalled();
  });

  it("ADR-0067 §7: a format nobody knows: it is received, and goes on by itself", async () => {
    const path = await api.getSheetPath("new");
    vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "received", data: await data(), path });
    const store = await loaded();
    store.startImport(file);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("Recibida, la estamos procesando"));
    expect(store.isImportShown.value).toBe(false);
  });

  it("ADR-0067 §6: an imported list says how it compares with the old reader", async () => {
    const [list] = (await data()).lists as [SupplierList];
    const control = { productCount: 2167, differenceCount: 0, differences: [] };
    expect(listStageNote({ ...list, control })).toBe(
      "Comparado con el lector: 2.167 productos, 0 diferencias",
    );
  });
});
