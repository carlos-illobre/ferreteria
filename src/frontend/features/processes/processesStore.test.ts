// The store of Procesos (CU-22 RF-PN-01 RF-PN-05 RF-PN-06 RF-PN-08 RF-PN-16): the list, the open diagram, editing it
// and leaving the editor, and what someone else's save or deletion does to the screen.
import { h } from "preact";
import { describe, expect, it, vi } from "vitest";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import * as api from "./api";
import { editing, fakeCanvas, loaded, names, resetEachTest, rowOf } from "./processesTestStore";
import { ProcessesContext } from "./ProcessesContext";
import { useProcesses } from "./useProcesses";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

describe("the list", () => {
  it("CU-22: every piece of the screen reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useProcesses, (inner) => h(ProcessesContext.Provider, { value: store }, inner))).toBe(
      store,
    );
  });

  it("RF-PN-01: the diagrams, the last changed first; the computer has the first open beside them", async () => {
    const store = await loaded();
    expect(names(store).slice(0, 2)).toEqual(["Venta en el mostrador", "Recepción de mercadería"]);
    expect(store.openId.value).toBe("sale");
    await store.open("receive");
    expect(store.opened.value?.name).toBe("Recepción de mercadería");
    expect(store.isPageOpen.value).toBe(true);
  });

  it("RF-PN-16: the phone opens none until one is touched, and goes back to the list", async () => {
    const store = await loaded(true);
    expect(store.openId.value).toBeNull();
    await store.open("sale");
    store.closePage();
    expect(store.isPageOpen.value).toBe(false);
  });

  it("RF-PN-01: with none, nothing is open", async () => {
    vi.mocked(api.getProcessesData).mockResolvedValueOnce({ diagrams: [] });
    expect((await loaded()).openId.value).toBeNull();
  });

  it("RF-PN-08: one already gone opens as nothing", async () => {
    const store = await loaded();
    await store.open("gone");
    expect(store.opened.value).toBeNull();
    expect(() => rowOf(store, "gone")).toThrow("no diagram gone");
  });

  it("CU-22: opening another before the first arrives shows the last one opened", async () => {
    const store = await loaded();
    const first = store.open("receive");
    await store.open("count");
    await first;
    expect(store.opened.value?.id).toBe("count");
  });
});

describe("editing", () => {
  it("RF-PN-05: a change is unsaved; undo and redo follow the canvas", async () => {
    const store = await editing("receive");
    expect(store.isEditing.value).toBe(true);
    expect(store.isDirty.value).toBe(true);
    expect([store.canUndo.value, store.canRedo.value]).toEqual([true, false]);
  });

  it("RF-PN-05: without a canvas yet nothing can be undone", async () => {
    const store = await loaded();
    store.changed(emptyModel());
    expect(store.canUndo.value).toBe(false);
    expect(store.canRedo.value).toBe(false);
  });

  it("RF-PN-06: «Listo» with unsaved changes asks; «Salir sin guardar» leaves and draws it as saved", async () => {
    const store = await editing("receive");
    store.finishEdit();
    expect(store.layer.value).toBe("leave");
    store.leave();
    expect(store.isEditing.value).toBe(false);
    expect(store.isDirty.value).toBe(false);
    expect(api.getDiagram).toHaveBeenLastCalledWith("receive");
  });

  it("RF-PN-06: «Listo» without changes just leaves", async () => {
    const store = await loaded();
    await store.open("receive");
    store.canvas.current = fakeCanvas();
    store.startEdit();
    store.finishEdit();
    expect(store.layer.value).toBeNull();
    expect(store.isEditing.value).toBe(false);
  });
});

describe("someone else", () => {
  it("RF-PN-08: saved the open one: who looks sees it at once, with who did it", async () => {
    const store = await loaded();
    await store.open("receive");
    await store.hear({ id: "receive", kind: "saved", by: "Usuario de prueba B" });
    expect(store.heard.value?.by).toBe("Usuario de prueba B");
    expect(api.getDiagram).toHaveBeenCalledTimes(2);
  });

  it("RF-PN-08: saved the one being edited: the drawing on screen stays", async () => {
    const store = await editing("receive");
    await store.hear({ id: "receive", kind: "saved", by: "Usuario de prueba B" });
    expect(store.isDirty.value).toBe(true);
    expect(api.getDiagram).toHaveBeenCalledOnce();
  });

  it("RF-PN-08: another diagram changed: only the list follows", async () => {
    const store = await loaded();
    await store.open("receive");
    await store.hear({ id: "count", kind: "saved", by: "Usuario de prueba B" });
    expect(store.heard.value).toBeNull();
    expect(api.getProcessesData).toHaveBeenCalledTimes(2);
  });

  it("RF-PN-08: deleted the open one: «Cerrar» opens the first one left on the computer", async () => {
    const store = await loaded();
    await store.open("receive");
    await store.hear({ id: "receive", kind: "deleted", by: "Usuario de prueba C" });
    store.leave();
    await store.dropGone();
    expect(store.openId.value).toBe("sale");
    expect(store.heard.value).toBeNull();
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
    expect(heard).toHaveBeenCalledWith({ id: "order", kind: "saved", by: "Usuario de prueba B" });
    expect(heard).toHaveBeenCalledWith({ id: "giveBack", kind: "deleted", by: "Usuario de prueba C" });
    stop();
    expect(await api.getDiagram("giveBack")).toBeNull();
  });
});
