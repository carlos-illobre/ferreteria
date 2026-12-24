// Whose the unsaved drawing of Procesos is (RNF-29, RF-GE-04; S6 UI-2, UI-4): it opens again only for the account that
// drew it, once the server said who is in, and nothing is kept after «Salir».
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { personValue } from "@domain/KeptForPerson/personValue";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { emptyModel } from "@modules/bpmn/shared/emptyModel";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { forgetKeptDrawing, keptDrawingKey } from "./forgetKeptDrawing";
import { keepDrawing, recoverDrawing } from "./keptDrawing";
import { editing, loaded, resetEachTest } from "./processesTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@lib/dev/mockDelay", () => ({
  mockDelay: (_ms: number, value?: unknown) => Promise.resolve(value),
}));
resetEachTest();
beforeEach(() => {
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
  whoIsIn.value = accountMark("usuario1@ejemplo.com");
});
afterEach(() => {
  whoIsIn.value = null;
});

const kept = (): string | null => personValue.read(keptDrawingKey);

describe("whose the unsaved drawing is", () => {
  it("S6 UI-2: a drawing another account left in this tab is never opened, nor before the server said who is in", async () => {
    const store = await editing("receive");
    keepDrawing(store)();
    whoIsIn.value = null;
    expect(await recoverDrawing(await loaded())).toBe(false);
    whoIsIn.value = accountMark("usuario9@ejemplo.com");
    expect(await recoverDrawing(await loaded())).toBe(false);
    whoIsIn.value = accountMark("usuario1@ejemplo.com");
    expect(kept()).toBeNull();
  });

  it("S6 UI-4: changes after «Salir» do not put the drawing back on the device", async () => {
    const store = await editing("receive");
    const stop = keepDrawing(store);
    forgetKeptDrawing();
    whoIsIn.value = null;
    store.changed(emptyModel());
    whoIsIn.value = accountMark("usuario1@ejemplo.com");
    expect(kept()).toBeNull();
    stop();
  });
});
