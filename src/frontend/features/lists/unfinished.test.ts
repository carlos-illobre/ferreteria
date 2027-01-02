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
import { data, file, loaded, openAnomalies, pending, waiting } from "./listsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

// Planillas with that sheet on its way, as an upload leaves it.
const uploaded = async (sheetId = "unanswered"): Promise<ListsStore> => {
  const all = { ...(await data()), unfinished: [waiting] };
  const path = await api.getSheetPath(sheetId);
  vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "received", data: all, path });
  const store = await loaded();
  store.startImport(file);
  await vi.waitFor(() => expect(store.side.value).toBe("wait"));
  return store;
};

describe("a sheet that is not imported yet (RF-LP-21)", () => {
  it("RF-LP-21: one with something to say waits at the side; one nobody knows goes on by itself", async () => {
    const store = await uploaded();
    expect(store.unfinished.value).toEqual([waiting]);
    expect(store.isImportShown.value).toBe(false);
    expect(lastToast()?.text).toBe("Recibida: falta algo para poder importarla");
    await uploaded("new");
    expect(lastToast()?.text).toBe("Recibida, la estamos procesando");
  });

  it("RF-LP-21: «Sacar de la lista» takes it away", async () => {
    const store = await uploaded();
    store.discard(waiting);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se importó «precios.xlsx»"));
    expect(store.side.value).toBe("summary");
  });

  it("RF-GE-02: what fails leaves it waiting, and «Reintentar» does it", async () => {
    const store = await uploaded();
    vi.mocked(api.discardSheet).mockRejectedValueOnce(httpFailure("saveFailed"));
    store.discard(waiting);
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo sacar la planilla"));
    expect(store.side.value).toBe("wait");
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(store.side.value).toBe("summary");
  });

  it("RF-LP-20: the sheet in force again says it is already imported", async () => {
    const all = await data();
    const [list] = all.lists as [SupplierList];
    const inForce = { by: "Ana Pérez", on: "02/12" };
    vi.mocked(api.importSheet).mockResolvedValueOnce({ kind: "same", data: all, list, inForce });
    (await loaded()).startImport(file);
    await vi.waitFor(() =>
      expect(lastToast()?.text).toBe(`La planilla de ${list.supplier} ya está importada`),
    );
    expect(openAnomalies).not.toHaveBeenCalled();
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
