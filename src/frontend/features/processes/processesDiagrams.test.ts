// The store of Procesos (CU-22 RF-PN-01 RF-PN-07 RF-PN-09 RF-PN-13 RNF-08): a new diagram, its name, going back to an
// earlier version and deleting one with «Deshacer».
import { describe, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { HttpError } from "@lib/http/HttpError";
import * as api from "./api";
import { loaded, names, resetEachTest, rowOf } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

describe("a new diagram and its name", () => {
  it("RF-PN-01: a name already used is said in the form, which stays open", async () => {
    const store = await loaded();
    store.layer.value = "new";
    await store.create({ name: "cierre de caja", description: "" });
    expect(store.nameProblem.value).toBe("Ya hay un diagrama con ese nombre.");
    expect(store.layer.value).toBe("new");
    expect(store.isSaving.value).toBe(false);
  });

  it("S6 SRV-2 RF-PN-13: with as many diagrams as allowed, the form says so and stays open", async () => {
    const store = await loaded();
    store.layer.value = "new";
    vi.mocked(api.createDiagram).mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 409, code: "too_many_diagrams", message: "" }),
    );
    await store.create({ name: "Otro", description: "" });
    expect(store.nameProblem.value).toBe(
      "Ya hay 500 diagramas, el máximo. Borrá los que no uses para hacer otro.",
    );
    expect(store.layer.value).toBe("new");
  });

  it("S6 SRV-8 RF-PN-13: a name the server would refuse is said in the form, and nothing is sent", async () => {
    const store = await loaded();
    store.layer.value = "new";
    await store.create({ name: "Ven\u200Bta", description: "" });
    expect(store.nameProblem.value).toBe(
      "Escribí el nombre con letras o números, sin saltos de línea ni caracteres invisibles.",
    );
    expect(api.createDiagram).not.toHaveBeenCalled();
  });

  it("CU-22: the new one opens in the editor, first in the list", async () => {
    const store = await loaded();
    store.layer.value = "new";
    await store.create({ name: "Cobro con tarjeta", description: "" });
    expect(store.layer.value).toBeNull();
    expect(store.opened.value?.name).toBe("Cobro con tarjeta");
    expect(store.isEditing.value).toBe(true);
    expect(names(store)[0]).toBe("Cobro con tarjeta");
  });

  it("RF-PN-13: «Cambiar nombre» changes name and description, not the drawing", async () => {
    const store = await loaded();
    await store.open("receive");
    const xml = store.opened.value?.xml;
    await store.rename({ name: "Recepción", description: "Del remito al stock" });
    expect(store.opened.value?.name).toBe("Recepción");
    expect(store.opened.value?.xml).toBe(xml);
    expect(lastToast()?.text).toBe("Listo: se cambió el nombre.");
    await store.rename({ name: "Venta en el mostrador", description: "" });
    expect(store.nameProblem.value).toBe("Ya hay un diagrama con ese nombre.");
  });

  it("CU-22: without an open diagram there is nothing to rename or restore", async () => {
    const store = await loaded(true);
    await store.rename({ name: "Otro", description: "" });
    await store.restore({
      version: 1,
      xmlBytes: 0,
      savedBy: "Usuario de prueba B",
      savedWhen: "Ayer, 17:25",
    });
    expect(api.renameDiagram).not.toHaveBeenCalled();
    expect(api.restoreDiagram).not.toHaveBeenCalled();
  });

  it("CU-22: another failure is not a name problem", async () => {
    const store = await loaded();
    vi.mocked(api.createDiagram).mockRejectedValueOnce(new Error("down"));
    await expect(store.create({ name: "X", description: "" })).rejects.toThrow("down");
    expect(store.nameProblem.value).toBeNull();
  });
});

describe("versions", () => {
  it("RF-PN-07: going back saves it as a new version; the current one goes to the earlier ones", async () => {
    const store = await loaded();
    await store.open("order");
    const [earlier] = (await api.listVersions("order")).versions;
    if (!earlier) throw new Error("no versions");
    store.layer.value = "versions";
    await store.restore(earlier);
    expect(store.layer.value).toBeNull();
    // Usuario de prueba B had saved it once meanwhile (the mocks' scenario): 3, and back is 4.
    expect(store.opened.value?.version).toBe(4);
    expect(lastToast()?.text).toBe(`Listo: el diagrama volvió a la versión del ${earlier.savedWhen}.`);
    expect((await api.listVersions("order")).versions).toHaveLength(2);
    expect(await api.getVersion("order", 99)).toBeNull();
    await expect(api.restoreDiagram({ id: "order", version: 3, from: 99 })).rejects.toThrow();
  });
});

describe("deleting", () => {
  it("RF-PN-09: gone at once and sent 5 s later; the computer opens the first one left", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    const row = store.diagrams.value[0];
    if (!row) throw new Error("no diagrams");
    store.remove(row);
    expect(names(store)).not.toContain(row.name);
    expect(lastToast()?.text).toBe(`Se borró el diagrama «${row.name}».`);
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.deleteDiagram).toHaveBeenCalledWith({ id: row.id, version: row.version }, expect.any(String));
    expect(store.openId.value).toBe(store.diagrams.value[0]?.id);
    expect(store.opened.value?.id).toBe(store.openId.value);
    expect(names(store)).not.toContain(row.name);
  });

  it("RNF-08: «Deshacer» puts it back and sends nothing", async () => {
    vi.useFakeTimers();
    const store = await loaded();
    const row = store.diagrams.value[0];
    if (!row) throw new Error("no diagrams");
    store.remove(row);
    lastToast()?.onUndo?.();
    await vi.advanceTimersByTimeAsync(5000);
    expect(names(store)[0]).toBe(row.name);
    expect(store.openId.value).toBe(row.id);
    expect(api.deleteDiagram).not.toHaveBeenCalled();
  });

  it("RF-PN-09: on the phone, the open one closes back to the list", async () => {
    const phone = await loaded(true);
    await phone.open("count");
    phone.remove(rowOf(phone, "count"));
    expect(phone.isPageOpen.value).toBe(false);
    expect(phone.openId.value).toBeNull();
    lastToast()?.onUndo?.();
  });

  it("RF-PN-09: deleting one not open leaves the open one; one never there answers its id", async () => {
    const desktop = await loaded();
    const open = desktop.openId.value;
    desktop.remove(rowOf(desktop, "close"));
    expect(desktop.openId.value).toBe(open);
    lastToast()?.onUndo?.();
    expect(await api.deleteDiagram({ id: "nothing", version: 1 })).toEqual({ id: "nothing" });
  });

  it("RF-PN-09: the last one deleted leaves nothing open", async () => {
    const all = (await api.getProcessesData()).diagrams;
    vi.mocked(api.getProcessesData).mockResolvedValueOnce({ diagrams: all.slice(0, 1) });
    const store = await loaded();
    const [only] = store.diagrams.value;
    if (!only) throw new Error("no diagrams");
    store.remove(only);
    expect(store.openId.value).toBeNull();
    expect(store.opened.value).toBeNull();
    lastToast()?.onUndo?.();
  });
});
