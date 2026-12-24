// What Procesos keeps and brings in (RF-GE-04, RF-PN-06, RF-PN-11, RNF-29): the unsaved drawing comes back after
// «Actualizar», read again like any file, and «Salir» forgets it; a file brought in is checked before it is read.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { myPermissions } from "@domain/Access/myPermissions";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import type { BpmnRead } from "@modules/bpmn/shared/types";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { personValue } from "@domain/KeptForPerson/personValue";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { bringFile } from "./bringFile";
import { canvasLimits } from "./canvasLimits";
import { forgetKeptDrawing, keptDrawingKey } from "./forgetKeptDrawing";
import { keepDrawing, recoverDrawing } from "./keptDrawing";
import { editing, loaded, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();
beforeEach(() => vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage)));

const kept = (): string | null => personValue.read(keptDrawingKey);

// S6 UI-2: what the tab keeps is for the account the server said is in (personValue).
beforeEach(() => {
  whoIsIn.value = accountMark("usuario1@ejemplo.com");
});
afterEach(() => {
  whoIsIn.value = null;
});

describe("the unsaved drawing", () => {
  it("RF-GE-04: kept while it changes and opened again in the editor, over the version it was drawn on", async () => {
    const store = await editing("receive");
    const stop = keepDrawing(store);
    expect(JSON.parse(kept() ?? "{}")).toMatchObject({ id: "receive", version: 3 });
    stop();
    const again = await loaded();
    expect(await recoverDrawing(again)).toBe(true);
    expect(again.openId.value).toBe("receive");
    expect(again.isEditing.value).toBe(true);
    expect(again.isDirty.value).toBe(true);
    expect(again.opened.value?.version).toBe(3);
  });

  it("RF-PN-06: once saved, or left without saving, nothing is kept", async () => {
    const store = await editing("receive");
    const stop = keepDrawing(store);
    store.leave();
    expect(kept()).toBeNull();
    stop();
  });

  it("RNF-29: «Salir» forgets it", async () => {
    const store = await editing("receive");
    keepDrawing(store)();
    forgetKeptDrawing();
    expect(await recoverDrawing(await loaded())).toBe(false);
  });

  it.each([
    { name: "not a drawing", value: "nada" },
    { name: "without its fields", value: JSON.stringify({ id: "receive" }) },
    {
      name: "a file the reader refuses",
      value: JSON.stringify({ id: "receive", version: 3, xml: "<!DOCTYPE x>" }),
    },
    { name: "of a diagram no longer there", value: JSON.stringify({ id: "gone", version: 1, xml: "" }) },
  ])("RF-PN-11: what comes back is read again: $name opens nothing and is forgotten", async ({ value }) => {
    personValue.write(keptDrawingKey, value);
    expect(await recoverDrawing(await loaded())).toBe(false);
    expect(kept()).toBeNull();
  });

  it("RF-PN-12: without «Cambiar procesos» it does not open", async () => {
    const store = await editing("receive");
    keepDrawing(store)();
    myPermissions.value = new Set(["processes.view"]);
    expect(await recoverDrawing(await loaded())).toBe(false);
    myPermissions.value = null;
  });

  it("RF-PN-08: deleted meanwhile, nothing opens", async () => {
    const store = await editing("receive");
    keepDrawing(store)();
    const again = await loaded();
    vi.spyOn(again, "open").mockImplementation(async () => undefined);
    expect(await recoverDrawing(again)).toBe(false);
  });
});

describe("bringing a file", () => {
  const read: BpmnRead = { model: emptyModel(), notices: [] };

  it("RF-PN-11: a file past the size allowed is refused before it is read", async () => {
    const store = await editing("receive");
    const big = { size: canvasLimits.maxBytes + 1, text: vi.fn() } as unknown as Blob;
    await bringFile(store, big);
    expect(big.text).not.toHaveBeenCalled();
    expect(store.layer.value).toBe("refused");
    expect(store.refusal.value).toContain("demasiado grande");
  });

  it("RF-PN-11: one the reader refuses says why, and the drawing stays", async () => {
    const store = await editing("receive");
    vi.mocked(store.canvas.current?.load ?? vi.fn()).mockReturnValue({ code: "not_bpmn", message: "" });
    await bringFile(store, new Blob(["hola"]));
    expect(store.refusal.value).toBe("Ese archivo no es un diagrama BPMN.");
  });

  it("RF-PN-11: one brought in says what changed; «Deshacer» of the editor takes it back", async () => {
    const store = await editing("receive");
    vi.mocked(store.canvas.current?.load ?? vi.fn()).mockReturnValue({
      ...read,
      notices: [{ code: "foreign_data_removed" }],
    });
    await bringFile(store, new Blob(["<bpmn/>"]));
    expect(lastToast()?.text).toBe(
      "Se trajo el diagrama del archivo. Se quitaron datos de otro programa que acá no se usan.",
    );
    expect(lastToast()?.isOk).toBe(false);
  });

  it("RF-PN-11: outside the editor, nothing is read", async () => {
    const store = await loaded();
    await bringFile(store, new Blob(["<bpmn/>"]));
    expect(store.layer.value).toBeNull();
  });
});
