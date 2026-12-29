// RF-RS-60 to RF-RS-62 RF-GE-05: which data are asked and how a save ends.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { reachOf } from "@lib/http/reachOf";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { askedSettings } from "./askedSettings";
import { savePayroll } from "./savePayroll";

beforeEach(() => (toastSettings.reachOf = reachOf));
afterEach(() => {
  toastSettings.reachOf = () => "refused";
  toastList.value = [];
});

describe("which data are asked of an employee", () => {
  const idsOf = async (id: string): Promise<string[]> =>
    askedSettings((await api.getEmployee(id)).settings).map(({ setting }) => setting);

  it("RF-RS-57: what the pay on top is, only with an agreed pay", async () => {
    expect(await idsOf("bruno")).toContain("agreedKind");
    expect(await idsOf("ana")).not.toContain("agreedKind");
  });

  it("RF-RS-64: a cashier collects money: it is not asked", async () => {
    expect(await idsOf("ana")).toContain("collectsMoney");
    const { settings } = await api.getEmployee("ana");
    const cashier = settings.map((view) =>
      view.setting === "category" ? { ...view, content: "cashierA" } : view,
    );
    expect(askedSettings(cashier).map(({ setting }) => setting)).not.toContain("collectsMoney");
  });
});

describe("saving", () => {
  const refused = (code: string): HttpError =>
    new HttpError({ kind: "saveFailed", status: 409, code, message: "" });
  const words = { failed: "No se pudo guardar", saved: "Se guardó" };

  it("RF-RS-60: says it and shows how it is now", async () => {
    const reload = vi.fn();
    await savePayroll(async () => undefined, { ...words, reload });
    expect([lastToast()?.text, reload.mock.calls.length]).toEqual(["Se guardó", 1]);
  });

  it.each([
    ["payslip_changed", "Otra persona lo cambió recién. Así quedó."],
    ["payslip_pending", "Primero hay que completar o confirmar lo que falta."],
    ["payslip_tax_id_taken", "Ya hay otro con ese número."],
    ["payslip_first_month_fixed", "Ya tiene recibos emitidos: su primer mes no cambia."],
    ["payslip_logo_refused", "Ese logo no se puede usar. Probá con otra imagen."],
  ])("RF-RS-63: a refusal (%s) is said, not tried again", async (code, text) => {
    const reload = vi.fn();
    await savePayroll(() => Promise.reject(refused(code)), { ...words, reload });
    expect([lastToast()?.text, lastToast()?.failure, reload.mock.calls.length]).toEqual([text, undefined, 1]);
  });

  it.each([
    ["The receipts are issued up to 2027-01.", "enero"],
    ["", "ese mes"],
  ])("UI-1 RF-RS-12 RF-RS-31: a closed month says what to do (%s)", async (message, month) => {
    const code = "payslip_month_issued";
    const closed = new HttpError({ kind: "saveFailed", status: 409, code, message });
    await savePayroll(() => Promise.reject(closed), { ...words, reload: vi.fn() });
    expect(lastToast()?.text).toBe(
      `Ya está emitido el recibo de ${month}. Primero anulá el de ${month}, o corregí el renglón en el que sigue.`,
    );
  });

  it("RF-GE-05: anything else stays with «Reintentar»", async () => {
    const reload = vi.fn();
    const save = vi.fn().mockRejectedValueOnce(httpFailure("offline")).mockResolvedValue(undefined);
    await savePayroll(save, { ...words, reload });
    expect([lastToast()?.text, reload.mock.calls.length]).toEqual(["No se pudo guardar", 0]);
    await lastToast()?.failure?.onRetry();
    expect(reload).toHaveBeenCalledOnce();
    // ADR-0028 §6: for the server it is the same action, so somebody new is not loaded twice.
    const [[first], [second]] = save.mock.calls as [[string], [string]];
    expect(first).toBe(second);
  });
});
