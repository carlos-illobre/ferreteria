// RF-US-24 RF-GE-05 (S5 UI-1): the same account loses a permission while something it did on a screen it can no longer
// open still waits for its «Deshacer», or failed and waits for «Reintentar». It is never sent (the server would refuse
// it and take it for a request the screen never offers) and the person is told, with the gate's own words. What
// belongs to a screen still open to them stays.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { dropLost } from "./dropLost";

const send = vi.fn(async () => ({}));
const done = (name: string): void =>
  sendWithUndo({
    toast: { text: `Se anotó «${name}»`, isOk: true },
    send,
    undo: vi.fn(),
    failedText: `No se pudo guardar «${name}»`,
    savedText: `Se guardó «${name}»`,
  });
const at = (place: string): void => {
  toastSettings.placeOf = () => place;
};
const nothing = new Set<PermissionId>();
const texts = (): string[] => toastList.value.map(({ text }) => text);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
  toastSettings.placeOf = () => "";
});

describe("dropLost", () => {
  it("S5 UI-1: without «Costos fijos», what waits there is not sent and it says «No se hizo el cambio»", async () => {
    at("expenses");
    done("Agua");
    at("anomalies");
    done("Precio cambiado");
    const now = new Set<PermissionId>(["anomalies.view"]);
    dropLost(now, nothing);
    expect(texts()).toEqual(["Se anotó «Precio cambiado»", "No se hizo el cambio"]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).toHaveBeenCalledOnce();
  });

  it("S5 UI-1: with every screen still open, or a place outside the menu, nothing goes and nothing is said", async () => {
    at("expenses");
    done("Agua");
    at("privacy");
    done("Otra cosa");
    dropLost(new Set<PermissionId>(["expenses.manage"]), nothing);
    expect([waitingSends.size, texts()]).toEqual([2, ["Se anotó «Agua»", "Se anotó «Otra cosa»"]]);
  });

  it("S4 UI-16 RF-AU-11: without «Actividad», a filter that failed there has no «Reintentar» left to accuse anyone", () => {
    at("audit");
    showFailure({
      text: "No se pudo cargar la actividad",
      retriedText: "Se cargó",
      isClosable: true,
      onRetry: async () => true,
    });
    dropLost(new Set<PermissionId>(["sell.charge"]), nothing);
    expect(texts()).toEqual(["No se hizo el cambio"]);
  });

  it("RF-EM-07: a comment waiting at Sugerencias stays for who never reviewed the reports, and goes with the permission of who did", () => {
    at("feedback");
    done("el comentario");
    const seller = new Set<PermissionId>(["sell.charge"]);
    dropLost(seller, new Set<PermissionId>(["sell.charge", "count.save"]));
    expect(waitingSends.size).toBe(1);
    dropLost(seller, new Set<PermissionId>(["feedback.manage"]));
    expect([waitingSends.size, texts()]).toEqual([0, ["No se hizo el cambio"]]);
  });
});
