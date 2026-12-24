// RF-AU-15, RF-AU-16 (CU-21, ADR-0050 §7): Administración says from which day lowered years apply, and saving how
// long the activity is kept keeps what was typed when it fails, with «Reintentar».
import { afterEach, describe, expect, it, vi } from "vitest";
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
  years: { value: 3, initial: 10, min: 2, max: 10 },
  checkDays: { value: 7, initial: 7, min: 1, max: 30 },
};

describe("how long the activity is kept, from Administración", () => {
  it("RF-AU-15: lowered years apply a week from today, on the shop's calendar", () => {
    expect(loweringDay(new Date("2026-12-11T13:00:00.000Z"))).toBe("18 de diciembre");
    expect(loweringDay(new Date("2026-12-25T02:00:00.000Z"))).toBe("31 de diciembre");
  });

  it("RF-AU-16: saved, the window gets what the server answers", async () => {
    vi.mocked(api.saveAuditKeeping).mockResolvedValueOnce(kept);
    const onSaved = vi.fn();
    await saveKeeping({ years: 3 }, onSaved);
    expect([api.saveAuditKeeping, onSaved].map((fn) => vi.mocked(fn).mock.calls)).toEqual([
      [[{ years: 3 }]],
      [[kept]],
    ]);
    expect(lastToast()).toBeUndefined();
  });

  it.each(["saveFailed", "sessionExpired", "offline"] as const)(
    "RF-GE-02: not saved (%s), what was typed stays and «Reintentar» saves it",
    async (kind) => {
      vi.mocked(api.saveAuditKeeping).mockRejectedValueOnce(httpFailure(kind)).mockResolvedValueOnce(kept);
      const onSaved = vi.fn();
      await saveKeeping({ years: 3 }, onSaved);
      expect([lastToast()?.text, onSaved.mock.calls.length]).toEqual([
        "No se pudo guardar cuánto se guarda la actividad",
        0,
      ]);
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(onSaved).toHaveBeenCalledWith(kept);
    },
  );

  it("RF-AU-16: without «Actividad» there is nothing to save", async () => {
    vi.mocked(api.saveAuditKeeping).mockResolvedValueOnce(null);
    const onSaved = vi.fn();
    await saveKeeping({ years: 3 }, onSaved);
    expect(onSaved).not.toHaveBeenCalled();
  });
});
