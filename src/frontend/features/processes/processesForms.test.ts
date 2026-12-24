// The new-diagram and rename forms after S6 (CU-22 RF-PN-01 RF-PN-08 RF-PN-13; S6 SRV-2, SRV-6, SRV-8): as many
// diagrams as allowed, a name the server would refuse, and a rename over a name someone else changed meanwhile.
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import * as api from "./api";
import { loaded, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

describe("the forms, after S6", () => {
  it("S6 SRV-6 RF-PN-08: «Cambiar nombre» sends the name and description it read; changed meanwhile, the form says so", async () => {
    const store = await loaded();
    await store.open("receive");
    vi.mocked(api.renameDiagram).mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 409, code: "diagram_changed", message: "" }),
    );
    await store.rename({ name: "Recepción", description: "Otra" });
    expect(api.renameDiagram).toHaveBeenCalledWith(
      expect.objectContaining({
        read: {
          name: "Recepción de mercadería",
          description: "Del remito al stock, con quién hace cada paso",
        },
      }),
    );
    expect(store.nameProblem.value).toBe(
      "Otra persona cambió este diagrama recién. Cerrá y volvé a abrirlo para ver cómo quedó.",
    );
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
});
