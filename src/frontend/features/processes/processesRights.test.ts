// Procesos without each permission (RF-PN-12, RF-US-22): its action is not drawn, and the store does not send it
// either; the server refuses it anyway (allow on each route). Also what the screen hears while it deletes.
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { myPermissions } from "@domain/Access/myPermissions";
import type { PermissionId } from "@modules/access/shared/types";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { bringFile } from "./bringFile";
import { editing, loaded, names, resetEachTest, rowOf } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();
afterEach(() => (myPermissions.value = null));

const only = (...ids: PermissionId[]): void => {
  myPermissions.value = new Set(ids);
};

describe("RF-PN-12: without «Cambiar procesos»", () => {
  it("RF-PN-12: the editor does not open and nothing is saved", async () => {
    const store = await editing("receive");
    only("processes.view");
    await store.save();
    await store.saveAsCopy();
    expect(api.saveDiagram).not.toHaveBeenCalled();
    store.startEdit();
    expect(store.isEditing.value).toBe(false);
  });

  it("RF-PN-12: no diagram is created, renamed or set back", async () => {
    const store = await loaded();
    await store.open("receive");
    only("processes.view", "processes.delete");
    await store.create({ name: "Nuevo", description: "" });
    await store.rename({ name: "Otro", description: "" });
    await store.restore({ version: 1, xmlBytes: 0, savedBy: "Usuario de prueba", savedWhen: "Ayer, 17:25" });
    expect(api.createDiagram).not.toHaveBeenCalled();
    expect(api.renameDiagram).not.toHaveBeenCalled();
    expect(api.restoreDiagram).not.toHaveBeenCalled();
  });

  it("RF-PN-12: no file is brought in", async () => {
    const store = await editing("receive");
    only("processes.view");
    await bringFile(store, new Blob(["<x/>"]));
    expect(store.canvas.current?.load).not.toHaveBeenCalled();
  });
});

describe("RF-PN-12: without «Borrar procesos»", () => {
  it("RF-PN-12: nothing is deleted", async () => {
    const store = await loaded();
    only("processes.view", "processes.edit");
    store.remove(rowOf(store, "close"));
    expect(names(store)).toContain("Cierre de caja");
    expect(lastToast()).toBeUndefined();
  });
});

describe("RF-PN-09: deleting while others write", () => {
  it("RF-PN-09: what was deleted here stays out of the list the server sends while «Deshacer» is offered", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    store.remove(rowOf(store, "close"));
    await store.hear({ id: "count", by: "Usuario de prueba B" });
    expect(names(store)).not.toContain("Cierre de caja");
    lastToast()?.onUndo?.();
    await store.hear({ id: "count", by: "Usuario de prueba B" });
    expect(names(store)).toContain("Cierre de caja");
  });

  it("S6 SRV-6 RF-PN-08: renamed by someone else before the delete went, it comes back and the screen says so", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    vi.mocked(api.deleteDiagram).mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 409, code: "diagram_changed", message: "" }),
    );
    store.remove(rowOf(store, "close"));
    await vi.advanceTimersByTimeAsync(5000);
    expect(names(store)).toContain("Cierre de caja");
    expect(lastToast()?.text).toBe(
      "Otra persona cambió este diagrama recién. Cerrá y volvé a abrirlo para ver cómo quedó.",
    );
  });

  it("RF-PN-09: a delete that did not reach the server shows it again in the list", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    vi.mocked(api.deleteDiagram).mockRejectedValueOnce(new Error("offline"));
    store.remove(rowOf(store, "close"));
    await vi.advanceTimersByTimeAsync(5000);
    await store.hear({ id: "count", by: "Usuario de prueba B" });
    expect(names(store)).toContain("Cierre de caja");
  });

  it("RF-PN-08: a change heard after an own write that failed is still said", async () => {
    const store = await editing("receive");
    vi.mocked(api.saveDiagram).mockRejectedValueOnce(new Error("offline"));
    const saving = store.save();
    const all = store.diagrams.value.map((row) =>
      row.id === "receive" ? { ...row, version: row.version + 1, updatedBy: "Usuario de prueba B" } : row,
    );
    vi.mocked(api.getProcessesData).mockResolvedValueOnce({ diagrams: all });
    await store.hear({ id: "receive", by: "Usuario de prueba B" });
    await saving;
    expect(store.heard.value?.by).toBe("Usuario de prueba B");
  });
});
