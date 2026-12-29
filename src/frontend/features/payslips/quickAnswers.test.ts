// RF-RS-60 RF-RS-62 RF-RS-63 RF-RS-67 RNF-08: a yes or no is answered in its row.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { settingIds } from "@modules/payslip/shared/settings";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { createQuickAnswers, type QuickAnswers } from "./createQuickAnswers";
import { quickContent, quickDatum } from "./quickDatum";
import { type AskedRow, quickRow } from "./quickRow";

vi.mock("./mocks/api", { spy: true });

const ask = (more: Partial<AskedRow> = {}): AskedRow => ({
  ...{ ownerId: "ana", ownerName: "Ana Ejemplo", setting: "drivesFar", month: "2026-12" },
  ...{ content: null, until: null, version: null, state: "missing", from: null, ...more },
});
const code = "payslip_changed";
const changed = new HttpError({ kind: "saveFailed", status: 409, code, message: code });
const yes = { content: true, until: null };
const no = { content: false, until: null };

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(api.saveSetting).mockResolvedValue({} as never);
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  waitingSends.clear();
  toastList.value = [];
});
const goBy = (): Promise<unknown> => vi.advanceTimersByTimeAsync(5000);

describe("which data", () => {
  it("RF-RS-67: a yes or no and a few options; never one that needs an amount, a date or a list", () => {
    const quick = settingIds.filter((setting) => quickDatum(setting));
    expect(quick.filter((setting) => !setting.startsWith("choice."))).toEqual([
      ...["collectsMoney", "dressesWindows", "drivesFar", "certificate"],
    ]);
    expect(quick.filter((setting) => setting.startsWith("choice."))).toEqual(
      settingIds.filter((setting) => setting.startsWith("choice.")),
    );
    expect(quickDatum("scale")).toBeNull();
  });

  it("RF-RS-67: long options go under the name", () => {
    expect(quickDatum("drivesFar")?.isShort).toBe(true);
    expect(quickDatum("choice.agreementHealthGroup")?.isShort).toBe(true);
    expect(quickDatum("choice.holidayOff")?.isShort).toBe(false);
    expect(["true", "false", "thirty"].map(quickContent)).toEqual([true, false, "thirty"]);
  });
});

describe("what the row shows", () => {
  const quick = quickDatum("drivesFar");
  const shown = (more: Partial<AskedRow>, answer?: typeof yes) => quick && quickRow(ask(more), quick, answer);

  it("RF-RS-62: nothing, or what comes proposed, until somebody answers", () => {
    expect(shown({})).toMatchObject({ value: "", state: "missing", since: null });
    expect(shown({ content: true, state: "proposed" })).toMatchObject({ value: "true", state: "proposed" });
  });

  it("RF-RS-63: answered, since when; stored, the month can be another", () => {
    expect(shown({}, no)).toMatchObject({
      ...{ value: "false", state: null, since: "Vale desde diciembre de 2026", canPickMonth: false },
    });
    const stored = { content: true, state: "confirmed", from: "2027-01", version: 1 } as const;
    expect(shown(stored)).toMatchObject({ since: "Vale desde enero de 2027", canPickMonth: true });
  });

  it("RF-RS-08: «Sí» to the certificate opens until when, under it", () => {
    const certificate = quickDatum("certificate");
    const after = (answer: typeof yes) =>
      certificate && quickRow(ask({ setting: "certificate" }), certificate, answer).after?.key;
    expect([after(yes), after(no)]).toEqual(["until", undefined]);
  });
});

describe("answering", () => {
  const started = (): QuickAnswers & { reload: ReturnType<typeof vi.fn> } => {
    const reload = vi.fn();
    return { ...createQuickAnswers(reload), reload };
  };

  it("RNF-08: it shows at once, is saved when «Deshacer» goes by, and then it is what is stored", async () => {
    const { answer, answerTo, reload } = started();
    answer(ask(), yes);
    expect(answerTo(ask())).toMatchObject(yes);
    expect(lastToast()?.text).toBe("«Hace viajes largos, como chofer o ayudante»: Sí");
    expect(api.saveSetting).not.toHaveBeenCalled();
    await goBy();
    expect(vi.mocked(api.saveSetting).mock.lastCall?.[0]).toEqual({
      ...{ ownerId: "ana", setting: "drivesFar", seen: null, from: "2026-12", content: true },
    });
    expect(reload).toHaveBeenCalledOnce();
    expect(answerTo(ask({ version: 1 }))).toBeUndefined();
  });

  it("RF-RS-62: what comes proposed is confirmed as it is, now", async () => {
    const { answer, confirm, reload } = started();
    answer(ask(), yes);
    confirm(ask({ setting: "choice.partialMonth", ownerId: "shop", content: "thirty", state: "proposed" }));
    expect(vi.mocked(api.saveSetting).mock.calls.map(([{ content }]) => content)).toEqual([true, "thirty"]);
    await goBy();
    expect(api.saveSetting).toHaveBeenCalledTimes(2);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("RNF-08: undone, nothing is saved and the row is as it was", async () => {
    const { answer, answerTo } = started();
    answer(ask(), yes);
    lastToast()?.onUndo?.();
    expect(answerTo(ask())).toBeUndefined();
    await goBy();
    expect(api.saveSetting).not.toHaveBeenCalled();
  });

  it("RF-RS-67: another answer in the same row takes its place; in another row, the one before is saved now", async () => {
    const { answer, answerTo } = started();
    answer(ask(), yes);
    answer(ask(), no);
    answer(ask({ setting: "certificate", ownerId: "shop" }), { content: true, until: "2027-04" });
    expect(api.saveSetting).toHaveBeenCalledOnce();
    expect(vi.mocked(api.saveSetting).mock.lastCall?.[0]).toMatchObject({
      setting: "drivesFar",
      content: false,
    });
    expect(answerTo(ask())).toMatchObject(no);
    expect(toastList.value.map(({ text }) => text)).toEqual([expect.stringContaining("Certificado")]);
    await goBy();
    expect(vi.mocked(api.saveSetting).mock.lastCall?.[0]).toMatchObject({ until: "2027-04" });
  });

  it("RF-RS-12: refused, it says why and the row is as it was; without a network, it waits for «Reintentar»", async () => {
    const { answer, answerTo, reload } = started();
    vi.mocked(api.saveSetting).mockRejectedValueOnce(changed);
    answer(ask(), yes);
    await goBy();
    expect(lastToast()?.text).toBe("Otra persona lo cambió recién. Así quedó.");
    expect(answerTo(ask())).toBeUndefined();
    expect(reload).toHaveBeenCalledOnce();
    vi.mocked(api.saveSetting).mockRejectedValueOnce(new Error("offline"));
    answer(ask(), yes);
    await goBy();
    expect(lastToast()?.text).toBe("No se pudo guardar «Hace viajes largos, como chofer o ayudante»");
    expect(answerTo(ask())).toMatchObject(yes);
  });
});
