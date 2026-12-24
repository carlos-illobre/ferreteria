// What S6 changed in saving (CU-22 RF-PN-08, S6 SRV-2, SRV-5, SRV-10): «Guardar el mío como copia» of a diagram
// deleted meanwhile, with the name on screen, and with as many diagrams as allowed; «Reintentar» after drawing on.
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { longProcess } from "@modules/bpmn/shared/modelFixtures";
import * as api from "./api";
import { editing, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

const refused = (code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code, message: code });

const retry = async (): Promise<void> => {
  await lastToast()?.failure?.onRetry();
};

describe("saving, after S6", () => {
  it("S6 SRV-5 RF-GE-02: drawn on after the first try failed, «Reintentar» saves the new drawing with a key of its own", async () => {
    const store = await editing("receive");
    vi.mocked(api.saveDiagram).mockRejectedValueOnce(
      new HttpError({ kind: "offline", status: 0, code: null, message: "" }),
    );
    await store.save();
    store.changed(longProcess(2));
    await retry();
    const calls = vi.mocked(api.saveDiagram).mock.calls;
    expect(new Set(calls.map((call) => call[1])).size).toBe(2);
    expect(new Set(calls.map((call) => call[2])).size).toBe(2);
    expect(store.isDirty.value).toBe(false);
  });

  it("S6 SRV-10 RF-PN-08: a copy of one already gone is still made, with the name and description on screen", async () => {
    const store = await editing("receive");
    await api.deleteDiagram({ id: "receive", version: 4 });
    await store.saveAsCopy();
    expect(api.saveDiagram).toHaveBeenCalledWith(
      {
        copyOf: "receive",
        name: "Recepción de mercadería",
        description: "Del remito al stock, con quién hace cada paso",
      },
      expect.any(String),
      expect.any(String),
    );
    expect(store.opened.value?.name).toBe("Recepción de mercadería (copia)");
    expect(store.opened.value?.description).toBe("Del remito al stock, con quién hace cada paso");
    await expect(api.saveDiagram({ copyOf: "nothing" }, "")).rejects.toThrow(HttpError);
  });
  it("S6 SRV-2 RF-PN-13: a copy with as many diagrams as allowed is said, and the drawing stays", async () => {
    const store = await editing("sale");
    vi.mocked(api.saveDiagram).mockRejectedValueOnce(refused("too_many_diagrams"));
    await store.saveAsCopy();
    expect(lastToast()?.text).toBe("Ya hay 500 diagramas, el máximo. Borrá los que no uses para hacer otro.");
    expect(store.isDirty.value).toBe(true);
  });
});
