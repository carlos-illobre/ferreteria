// RF-AU-15, RF-AU-16 (CU-21, ADR-0050 §7): Administración says from which day lowered years apply, and saving how
// long the activity is kept keeps what was typed when it fails, with «Reintentar» under the same key; a change made
// from numbers someone changed since is not saved, and the card reads them again (S4 UI-6, UI-7).
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./mocks/api";
import { loweringDay } from "./loweringDay";
import { saveKeeping } from "./saveKeeping";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  toastList.value = [];
  vi.clearAllMocks();
});

const kept = {
  inForce: 10,
  years: { value: 3, initial: 10, min: 2, max: 10 },
  checkDays: { value: 7, initial: 7, min: 1, max: 30 },
};
const change = { years: 3, seen: { years: 10, checkDays: 7 } };
const handlers = () => ({ onSaved: vi.fn(), onStale: vi.fn() });

describe("how long the activity is kept, from Administración", () => {
  it("RF-AU-15: lowered years apply a week from today, on the shop's calendar", () => {
    expect(loweringDay(new Date("2026-12-11T13:00:00.000Z"))).toBe("18 de diciembre");
    expect(loweringDay(new Date("2026-12-25T02:00:00.000Z"))).toBe("31 de diciembre");
  });

  it("RF-AU-16: saved, the window gets what the server answers", async () => {
    vi.mocked(api.saveAuditKeeping).mockResolvedValueOnce(kept);
    const on = handlers();
    await saveKeeping(change, on);
    expect(vi.mocked(api.saveAuditKeeping).mock.calls[0]?.[0]).toEqual(change);
    expect(on.onSaved).toHaveBeenCalledWith(kept);
    expect(lastToast()).toBeUndefined();
  });

  it.each(["saveFailed", "sessionExpired", "offline"] as const)(
    "RF-GE-02 S4 UI-6: not saved (%s), what was typed stays and «Reintentar» saves it with the same key",
    async (kind) => {
      vi.mocked(api.saveAuditKeeping).mockRejectedValueOnce(httpFailure(kind)).mockResolvedValueOnce(kept);
      const on = handlers();
      await saveKeeping(change, on);
      expect([lastToast()?.text, on.onSaved.mock.calls.length]).toEqual([
        "No se pudo guardar cuánto se guarda la actividad",
        0,
      ]);
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(on.onSaved).toHaveBeenCalledWith(kept);
      const [first, retried] = vi.mocked(api.saveAuditKeeping).mock.calls.map(([, key]) => key);
      expect(first).toBe(retried);
    },
  );

  it("S4 UI-6 UI-7: changed meanwhile, nothing is saved; it says so and the card reads them again", async () => {
    const stale = new HttpError({
      kind: "saveFailed",
      status: 409,
      code: "keeping_changed",
      message: "changed",
    });
    vi.mocked(api.saveAuditKeeping).mockRejectedValueOnce(stale);
    const on = handlers();
    await saveKeeping(change, on);
    expect([on.onStale.mock.calls.length, on.onSaved.mock.calls.length]).toEqual([1, 0]);
    expect(lastToast()?.text).toBe(
      "Otra persona cambió cuánto se guarda la actividad: mirá los números de nuevo.",
    );
  });

  it("RF-AU-16: without «Actividad» there is nothing to save", async () => {
    vi.mocked(api.saveAuditKeeping).mockResolvedValueOnce(null);
    const on = handlers();
    await saveKeeping(change, on);
    expect(on.onSaved).not.toHaveBeenCalled();
  });
});
