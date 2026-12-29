// RF-RS-47 RF-RS-60 to RF-RS-62 RF-GE-05: which data are asked, how a save ends, and the amounts hidden when the section opens.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { askedSettings } from "./askedSettings";
import { savePayroll } from "./savePayroll";
import { sectionPrivacy } from "./sectionPrivacy";

const privacy = vi.hoisted(() => ({ isPrivate: { value: false }, show: vi.fn() }));
vi.mock("@lib/privacy/privacy", () => ({ privacy }));
privacy.show.mockImplementation((isShown: boolean) => (privacy.isPrivate.value = !isShown));

afterEach(() => (toastList.value = []));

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
    ["payslip_pending", "Primero hay que confirmar lo demás que decide ese importe."],
    ["payslip_tax_id_taken", "Ya hay otro con ese número."],
    ["payslip_month_issued", "Ese mes ya tiene un recibo emitido."],
    ["payslip_logo_refused", "Ese logo no se puede usar. Probá con otra imagen."],
  ])("RF-RS-63: a refusal (%s) is said, not tried again", async (code, text) => {
    const reload = vi.fn();
    await savePayroll(() => Promise.reject(refused(code)), { ...words, reload });
    expect([lastToast()?.text, lastToast()?.failure, reload.mock.calls.length]).toEqual([text, undefined, 1]);
  });

  it("RF-GE-05: anything else stays with «Reintentar»", async () => {
    const reload = vi.fn();
    const save = vi.fn().mockRejectedValueOnce(httpFailure("offline")).mockResolvedValue(undefined);
    await savePayroll(save, { ...words, reload });
    expect([lastToast()?.text, reload.mock.calls.length]).toEqual(["No se pudo guardar", 0]);
    await lastToast()?.failure?.onRetry();
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe("the amounts (RF-RS-47)", () => {
  it("RF-RS-47: are hidden each time the section opens, and the eye goes back to how it was", () => {
    const eye = signal(privacy.isPrivate);
    sectionPrivacy.enter();
    expect(eye.value.value).toBe(true);
    // Shown by the person, they stay so from one of its screens to another.
    privacy.show(true);
    sectionPrivacy.leave("/pay-scale");
    sectionPrivacy.enter();
    expect(eye.value.value).toBe(false);
    sectionPrivacy.leave("/sell");
    sectionPrivacy.enter();
    expect(eye.value.value).toBe(true);
    sectionPrivacy.leave("/employee-of-the-month");
    expect(eye.value.value).toBe(false);
  });
});
