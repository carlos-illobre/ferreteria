// The store of Procesos (CU-22 RF-PN-06 RF-PN-08 RF-PN-13 RF-GE-02): «Guardar» and what can come back: someone else
// saved first, it was deleted, the room is full, or it did not reach the server.
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { editing, names, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

const refused = (code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code, message: code });

describe("saving", () => {
  it("RF-PN-06: saves over the version it opened; the editor stays open with nothing unsaved", async () => {
    const store = await editing("receive");
    await store.save();
    expect(api.saveDiagram).toHaveBeenCalledWith(
      { id: "receive", version: 3 },
      expect.stringContaining("<bpmn:definitions"),
    );
    expect(store.isDirty.value).toBe(false);
    expect(store.isEditing.value).toBe(true);
    expect(store.opened.value?.version).toBe(4);
    expect(lastToast()?.text).toBe("Listo: se guardó el diagrama.");
    expect(store.isSaving.value).toBe(false);
  });

  it("RF-PN-06: with nothing changed nothing is sent", async () => {
    const store = await editing("receive");
    store.edited.value = null;
    await store.save();
    store.opened.value = null;
    await store.save();
    await store.saveAsCopy();
    expect(api.saveDiagram).not.toHaveBeenCalled();
  });

  it("RF-PN-08: someone else saved first: it asks; «Guardar el mío como copia» saves «(copia)» and opens it", async () => {
    const store = await editing("sale");
    await store.save();
    expect(store.layer.value).toBe("conflict");
    expect(store.isDirty.value).toBe(true);
    await store.saveAsCopy();
    expect(store.layer.value).toBeNull();
    expect(store.opened.value?.name).toBe("Venta en el mostrador (copia)");
    expect(names(store)).toContain("Venta en el mostrador");
    expect(lastToast()?.text).toBe("Listo: se guardó como «Venta en el mostrador (copia)».");
  });

  it("RF-PN-08: a second copy is «(copia 2)»", async () => {
    const store = await editing("sale");
    await store.saveAsCopy();
    expect(store.opened.value?.name).toBe("Venta en el mostrador (copia 2)");
  });

  it("RF-PN-08: «Ver cómo quedó» drops what is own and opens what was saved", async () => {
    const store = await editing("receive");
    vi.mocked(api.saveDiagram).mockRejectedValueOnce(refused("diagram_changed"));
    await store.save();
    await store.seeLatest();
    expect(store.isEditing.value).toBe(false);
    expect(store.isDirty.value).toBe(false);
    expect(store.opened.value?.id).toBe("receive");
    store.opened.value = null;
    await store.seeLatest();
    expect(store.opened.value).toBeNull();
  });

  it("RF-PN-08: deleted meanwhile: the editor says so, and the copy is still saved", async () => {
    const store = await editing("receive");
    vi.mocked(api.saveDiagram).mockRejectedValueOnce(refused("diagram_not_found"));
    await store.save();
    expect(store.heard.value).toEqual({ id: "receive", kind: "deleted", by: "Otra persona" });
    store.openId.value = null;
    vi.mocked(api.saveDiagram).mockRejectedValueOnce(refused("diagram_not_found"));
    await store.save();
    expect(store.heard.value?.by).toBe("Otra persona");
  });

  it("RF-PN-13: the room for diagrams is full: said, and the drawing stays", async () => {
    const store = await editing("count");
    await store.save();
    expect(lastToast()?.text).toBe("Se llenó el lugar de los diagramas. Borrá diagramas que no uses.");
    expect(store.isDirty.value).toBe(true);
  });

  it("RF-GE-02: did not reach the server: the drawing stays and «Reintentar» saves it", async () => {
    const store = await editing("close");
    await store.save();
    expect(lastToast()?.text).toBe("No se pudo guardar el diagrama.");
    expect(store.isDirty.value).toBe(true);
    await lastToast()?.failure?.onRetry();
    expect(store.isDirty.value).toBe(false);
  });

  it("RF-PN-08: a copy of one already gone is still made; of one never there, refused", async () => {
    const store = await editing("receive");
    await api.deleteDiagram({ id: "receive", version: 4 });
    await store.saveAsCopy();
    expect(store.opened.value?.name).toBe("Recepción de mercadería (copia)");
    await expect(api.saveDiagram({ copyOf: "nothing" }, "")).rejects.toThrow(HttpError);
  });
});
