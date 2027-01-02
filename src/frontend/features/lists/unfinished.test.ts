// The sheets that are not imported yet, in Planillas (CU-04, RF-LP-20, RF-LP-21, ADR-0067 §7; ADR-0046 «Stores del frontend»): what an
// upload says, «Sin terminar», taking one away and what fails (RF-GE-02); and the sheet in force again.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SupplierList } from "@shared/lists/types";
import * as api from "./api";
import { listStageNote, listStageOf } from "./listStage";
import type { ListsStore } from "./ListsContext";
import { showNewSheet } from "./mocks/sheetPathApi";
import { data, file, loaded, go, pending, waiting } from "./listsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  showNewSheet("processing");
  vi.clearAllMocks();
  toastList.value = [];
});

// Planillas with that sheet on its way, as an upload leaves it.
const uploaded = async (
  sheetId = "unanswered",
  sheet = waiting,
  isInBackground = false,
): Promise<ListsStore> => {
  const all = { ...(await data()), unfinished: [sheet] };
  const path = await api.getSheetPath(sheetId);
  vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "received", data: all, path });
  const store = await loaded();
  store.startImport(file);
  if (isInBackground) store.isImportShown.value = false;
  await vi.waitFor(() => expect(store.unfinished.value).toEqual([sheet]));
  return store;
};

describe("a sheet that is not imported yet (RF-LP-21)", () => {
  it("RF-LP-21: one with something to say opens its question, and waits in «Sin terminar»", async () => {
    const store = await uploaded();
    expect(store.unfinished.value).toEqual([waiting]);
    expect(store.isImportShown.value).toBe(false);
    expect(go).toHaveBeenCalledWith("/lists/path/unanswered");
  });

  it("RF-LP-02: one nobody knows is said at the side while it is processed", async () => {
    const store = await uploaded("new", { ...waiting, step: "processing" });
    expect(store.side.value).toBe("received");
    expect(go).not.toHaveBeenCalled();
  });

  it("RF-LP-20: one older than the list in force opens its window", async () => {
    const store = await uploaded("older", { ...waiting, step: "older" });
    expect(store.window.value).toMatchObject({ kind: "older", path: { sheetId: "older" } });
    store.closeWindow();
    expect(store.window.value).toBeNull();
  });

  it("CU-04: in the background, a notice says it and takes there", async () => {
    await uploaded("unanswered", waiting, true);
    expect(go).not.toHaveBeenCalled();
    expect(lastToast()?.text).toBe("Recibida: falta algo para poder importarla");
    lastToast()?.action?.onClick();
    expect(go).toHaveBeenCalledWith("/lists/path/unanswered");
    await uploaded("new", { ...waiting, step: "processing" }, true);
    expect(lastToast()?.text).toBe("Recibida, la estamos procesando");
  });

  it("RF-LP-21: in the background, one with nothing to ask says that it goes in by itself", async () => {
    showNewSheet("importing");
    await uploaded("new", { ...waiting, step: "importing" }, true);
    expect(lastToast()?.text).toBe("Recibida: se importa en unos segundos");
  });

  it("RF-LP-21: a sheet in «Sin terminar» is not in the table too", async () => {
    const store = await loaded();
    const [first] = store.lists.value as [SupplierList];
    store.refresh({ ...(await data()), unfinished: [{ ...waiting, sheetId: String(first.sheetId) }] });
    expect(store.inTable.value).not.toContain(first);
    expect(store.inTable.value).toHaveLength(store.lists.value.length - 1);
  });

  it("RF-LP-21: «Quitar» takes it away", async () => {
    const store = await uploaded();
    store.discard(waiting);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se importó «precios.xlsx»"));
    expect(store.unfinished.value).toEqual([]);
  });

  it("RF-GE-02: what fails leaves it waiting, and «Reintentar» does it", async () => {
    const store = await uploaded();
    vi.mocked(api.discardSheet).mockRejectedValueOnce(httpFailure("saveFailed"));
    store.discard(waiting);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo quitar la planilla"));
    expect(store.unfinished.value).toEqual([waiting]);
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(store.unfinished.value).toEqual([]);
  });

  it("RF-LP-20: the sheet in force again says it is already imported, who uploaded it and when", async () => {
    const all = await data();
    const [list] = all.lists as [SupplierList];
    const inForce = { by: "Ana Pérez", on: "02/12" };
    vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "same", data: all, list, inForce });
    const store = await loaded();
    store.startImport(file);
    await vi.waitFor(() => expect(store.window.value).toEqual({ kind: "same", list, inForce }));
    expect(go).not.toHaveBeenCalled();
  });

  it("RF-LP-21: told that it moved on, the lists change; not while an import is being shown", async () => {
    const store = await loaded();
    const moved = { ...(await data()), unfinished: [waiting] };
    store.refresh(moved);
    expect(store.unfinished.value).toEqual([waiting]);
    store.importStep.value = 1;
    store.refresh({ ...moved, unfinished: [] });
    expect(store.unfinished.value).toEqual([waiting]);
  });

  it("RF-LP-21: its state in the list is where it is, and its row says so", async () => {
    const store = await loaded();
    expect(listStageOf(pending({ step: "failed" }))).toBe("unasked");
    store.tellState(pending({ step: "failed" }));
    expect(lastToast()?.text).toContain("Avisado en Anomalías");
    for (const [step, stage, said] of [
      ["question", "asking", "Tiene una pregunta para contestar"],
      ["processing", "processing", "La estamos procesando"],
      ["importing", "importing", "Se importa sola en unos segundos: todavía no cambió ningún precio"],
    ] as const) {
      expect(listStageOf(pending({ step }))).toBe(stage);
      store.tellState(pending({ step }));
      expect(lastToast()).toMatchObject({ text: said });
      expect(lastToast()?.action).toBeUndefined();
    }
  });

  it("RF-LP-22: an imported list says how many of its cells were checked", async () => {
    const [list] = (await data()).lists as [SupplierList];
    expect(listStageNote({ ...list, checkedCells: 8204 })).toBe("Coinciden 8.204 celdas de datos");
  });
});
