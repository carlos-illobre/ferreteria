// «Guardar el mío como copia» (CU-22 RF-PN-08, S6 SRV-2, SRV-10): of a diagram deleted meanwhile, with the name on
// screen; and with as many diagrams as allowed.
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { editing, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

const refused = (code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code, message: code });

describe("saving a copy", () => {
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
