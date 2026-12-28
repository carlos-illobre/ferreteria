// What someone else's save or deletion does to the screen of Procesos (CU-22 RF-PN-08): who looks sees it at once,
// who edits keeps the drawing, and what this screen wrote itself is not said.
import { describe, expect, it, vi } from "vitest";
import * as api from "./api";
import type { ProcessesStore } from "./ProcessesContext";
import { deletedByOther, editing, loaded, resetEachTest, rowOf } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

describe("someone else", () => {
  // The mocks' list says it: «Recepción de mercadería» saved again by «Usuario de prueba B».
  const savedByOther = (store: ProcessesStore, id: string): void => {
    const all = store.diagrams.value.map((row) =>
      row.id === id ? { ...row, version: row.version + 1, updatedBy: "Usuario de prueba B" } : row,
    );
    vi.mocked(api.getProcessesData).mockResolvedValueOnce({ diagrams: all });
  };

  it("RF-PN-08: saved the open one: who looks sees it at once, with who did it", async () => {
    const store = await loaded();
    await store.open("receive");
    savedByOther(store, "receive");
    await store.hear({ id: "receive", by: "Usuario de prueba B" });
    expect(store.heard.value).toEqual({ id: "receive", kind: "saved", by: "Usuario de prueba B" });
    expect(api.getDiagram).toHaveBeenCalledTimes(2);
  });

  it("RF-PN-08: saved the one being edited: the drawing on screen stays", async () => {
    const store = await editing("receive");
    savedByOther(store, "receive");
    await store.hear({ id: "receive", by: "Usuario de prueba B" });
    expect(store.heard.value?.kind).toBe("saved");
    expect(store.isDirty.value).toBe(true);
    expect(api.getDiagram).toHaveBeenCalledOnce();
  });

  it("RF-PN-08: what this screen saved itself is not said, even when heard before its own answer", async () => {
    const store = await editing("receive");
    const saving = store.save();
    await store.hear({ id: "receive", by: "Usuario de prueba B" });
    await saving;
    expect(store.heard.value).toBeNull();
    expect(store.opened.value?.version).toBe(rowOf(store, "receive").version);
  });

  it("RF-PN-08: another diagram changed: only the list follows", async () => {
    const store = await loaded();
    await store.open("receive");
    savedByOther(store, "count");
    await store.hear({ id: "count", by: "Usuario de prueba B" });
    expect(store.heard.value).toBeNull();
    expect(rowOf(store, "count").updatedBy).toBe("Usuario de prueba B");
  });

  it("RF-PN-08: a change heard while the open one is still loading waits for it to load", async () => {
    const store = await loaded();
    store.opened.value = null;
    savedByOther(store, "sale");
    await store.hear({ id: "sale", by: "Usuario de prueba B" });
    expect(store.heard.value).toBeNull();
  });

  it("RF-PN-08: deleted the open one: said with who; «Cerrar» opens the first one left on the computer", async () => {
    const store = await loaded();
    await store.open("receive");
    await deletedByOther("receive");
    await store.hear({ id: "receive", by: "Usuario de prueba C" });
    expect(store.heard.value).toEqual({ id: "receive", kind: "deleted", by: "Usuario de prueba C" });
    store.leave();
    await store.dropGone();
    expect(store.openId.value).toBe("sale");
    expect(store.heard.value).toBeNull();
  });

  it("RF-PN-08: what was sent while the event channel was cut is asked for: the open one, or only the list", async () => {
    const store = await loaded();
    store.openId.value = null;
    savedByOther(store, "count");
    await store.hear(null);
    expect([rowOf(store, "count").updatedBy, store.heard.value]).toEqual(["Usuario de prueba B", null]);
    await store.open("count");
    await deletedByOther("count");
    await store.hear(null);
    expect(store.heard.value).toEqual({ id: "count", kind: "deleted", by: "Otra persona" });
  });

  it("RF-PN-08: on the phone it goes back to the list", async () => {
    const store = await loaded(true);
    await store.open("receive");
    await store.dropGone();
    expect(store.openId.value).toBeNull();
    expect(store.isPageOpen.value).toBe(false);
  });

  it("RF-PN-08: the mocks: someone saves «Pedido a un proveedor» a moment after it opens, and deletes «Devolución de un producto»", async () => {
    const store = await loaded();
    const heard = vi.fn();
    const stop = api.listenDiagramChanges(heard);
    await store.open("order");
    await store.open("giveBack");
    await vi.waitFor(() => expect(heard).toHaveBeenCalledTimes(2));
    expect(heard).toHaveBeenCalledWith({ id: "order", by: "Usuario de prueba B" });
    expect(heard).toHaveBeenCalledWith({ id: "giveBack", by: "Usuario de prueba C" });
    stop();
    expect(await api.getDiagram("giveBack")).toBeNull();
    expect((await api.getDiagram("order"))?.diagram.updatedBy).toBe("Usuario de prueba B");
  });
});
