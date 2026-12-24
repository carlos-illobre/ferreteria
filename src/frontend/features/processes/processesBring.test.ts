// Bringing a file after S6 (RF-PN-11, RF-PN-13; S6 UI-5): a drawing that, written as it would be saved, passes the
// size allowed is taken back at once and refused, so it is never left on screen to be lost on reloading.
import { describe, expect, it, vi } from "vitest";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import { longProcess } from "@modules/bpmn/shared/modelFixtures";
import { bringFile } from "./bringFile";
import { editing, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();

describe("bringing a file, after S6", () => {
  it("S6 UI-5 RF-PN-13: one that, written as it would be saved, passes the size allowed is taken back and refused", async () => {
    const store = await editing("receive");
    const canvas = store.canvas.current;
    if (!canvas) throw new Error("no canvas");
    vi.mocked(canvas.load).mockReturnValue({ model: longProcess(3000), notices: [] });
    await bringFile(store, new Blob(["<bpmn/>"]));
    expect(canvas.undo).toHaveBeenCalledOnce();
    expect(store.refusal.value).toBe("El diagrama es demasiado grande: pesa más de 512 KB.");
  });

  it("S6 UI-5 RF-PN-11: one that fits stays", async () => {
    const store = await editing("receive");
    const canvas = store.canvas.current;
    if (!canvas) throw new Error("no canvas");
    vi.mocked(canvas.load).mockReturnValue({ model: emptyModel(), notices: [] });
    await bringFile(store, new Blob(["<bpmn/>"]));
    expect(canvas.undo).not.toHaveBeenCalled();
    expect(store.refusal.value).toBeNull();
  });
});
