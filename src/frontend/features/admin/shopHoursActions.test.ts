// The store of Administración, the shop's hours (RF-CF-04; ADR-0046 «Stores del frontend»): a day open or closed,
// its times, back to the initial hours, saved with the parameters for everyone, and what fails to save.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { ParamValues } from "@shared/admin/types";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";
import type { ChangedDay } from "@shared/shopHours/types";
import type { AdminStore } from "./AdminContext";
import * as api from "./api";
import { createAdmin } from "./createAdmin";
import { paramActions } from "./paramActions";
import { shopHoursActions } from "./shopHoursActions";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<AdminStore> => {
  const admin = createAdmin(await api.getAdminData());
  return { ...admin, ...paramActions(admin), ...shopHoursActions(admin) } as AdminStore;
};
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
const saturday = { opens: 540, closes: 780 };
// Taps «−» or «+» some times.
const step = (store: AdminStore, at: { day: number; moment: "opens" | "closes" }, taps: number): void => {
  for (let tap = 0; tap < Math.abs(taps); tap++) store.stepDayTime(at.day, at.moment, taps > 0 ? 1 : -1);
};

// As the server: the days sent, over the ones in use.
const merged = (changed: ChangedDay[]): ShopHours =>
  initialShopHours.map((opening, day) => {
    const sent = changed.find((other) => other.day === day);
    return sent ? sent.opening : opening;
  });

beforeEach(() => {
  vi.mocked(api.saveShopHours).mockImplementation(async (changed) => merged(changed));
  vi.mocked(api.saveParams).mockImplementation(async (values) => values as ParamValues);
});

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("changing the shop's hours (RF-CF-04)", () => {
  it("RF-CF-04: it starts with the hours in use, Monday to Friday from 9 to 17, with nothing to save", async () => {
    const store = await loaded();
    expect(store.typedHours.value).toEqual(initialShopHours);
    expect(store.pendingCount.value).toBe(0);
  });

  it("RF-CF-04: opening Saturday and changing its closing waits for «Guardar cambios»", async () => {
    const store = await loaded();
    store.setDayOpen(5, true);
    step(store, { day: 5, moment: "closes" }, -8);
    expect(store.typedHours.value[5]).toEqual(saturday);
    expect(store.changedDays.value).toEqual([5]);
    expect(store.pendingCount.value).toBe(1);
  });

  it("RF-CF-04: a closed day; opened again, it takes back its hours", async () => {
    const store = await loaded();
    store.setDayOpen(0, false);
    expect(store.typedHours.value[0]).toBeNull();
    store.setDayOpen(0, true);
    expect(store.typedHours.value[0]).toEqual(initialShopHours[0]);
    expect(store.changedDays.value).toEqual([]);
  });

  it("RF-CF-04: a time stepped on a closed day opens it from the usual hours", async () => {
    const store = await loaded();
    store.stepDayTime(6, "opens", 1);
    expect(store.typedHours.value[6]).toEqual({ opens: 570, closes: 1020 });
  });

  it("RF-CF-04: the times stay within the day, 00:00 to 23:30", async () => {
    const store = await loaded();
    step(store, { day: 0, moment: "opens" }, -20);
    step(store, { day: 0, moment: "closes" }, 20);
    expect(store.typedHours.value[0]).toEqual({ opens: 0, closes: 1410 });
  });

  it("RF-CF-04: closing before opening is not valid and cannot be saved", async () => {
    const store = await loaded();
    step(store, { day: 0, moment: "opens" }, 16);
    expect(store.invalidDays.value).toEqual([0]);
    expect(store.invalidCount.value).toBe(1);
  });

  it("RF-CF-04: «Volver a …» brings the initial hours back", async () => {
    const store = await loaded();
    store.setDayOpen(2, false);
    store.hoursToInitial();
    expect(store.typedHours.value).toEqual(initialShopHours);
    expect(lastToast()).toMatchObject({ text: "Volvió al horario inicial", isOk: true });
  });

  it("CU-02: «Descartar» brings back the hours in use", async () => {
    const store = await loaded();
    store.setDayOpen(2, false);
    store.discard();
    expect(store.changedDays.value).toEqual([]);
  });
});

describe("saving the shop's hours (RF-CF-04)", () => {
  it("RF-CF-04: only the day changed goes when only it changed; «Deshacer» saves the one of before", async () => {
    const store = await loaded();
    store.setDayOpen(5, true);
    await store.save();
    expect(api.saveShopHours).toHaveBeenCalledWith([{ day: 5, opening: initialShopHours[0] }]);
    expect(api.saveParams).not.toHaveBeenCalled();
    expect(store.savedHours.value[5]).toEqual(initialShopHours[0]);
    expect(store.idleNote.value).toBe("Guardado recién");
    expect(lastToast()?.undoneText).toBe("Volvió el valor de antes");
    lastToast()?.onUndo?.();
    expect(store.typedHours.value).toEqual(initialShopHours);
    expect(api.saveShopHours).toHaveBeenLastCalledWith([{ day: 5, opening: null }]);
  });

  it("RF-CF-02: the hours and a parameter go together, in one «Guardar cambios»", async () => {
    const store = await loaded();
    store.type("pcts0", "350");
    store.setDayOpen(0, false);
    expect(store.pendingCount.value).toBe(2);
    await store.save();
    expect(api.saveParams).toHaveBeenCalledWith({ pcts0: 350 });
    expect(api.saveShopHours).toHaveBeenCalledWith([{ day: 0, opening: null }]);
    expect(lastToast()?.undoneText).toBe("Volvieron los valores de antes");
    expect(store.pendingCount.value).toBe(0);
  });

  it.each(failures)(
    "RF-GE-02: a save that fails (%s) keeps the hours typed; «Reintentar» saves them",
    async (kind) => {
      vi.mocked(api.saveShopHours).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      store.setDayOpen(0, false);
      await store.save();
      expect(store.typedHours.value[0]).toBeNull();
      expect(store.savedHours.value[0]).toEqual(initialShopHours[0]);
      expect(lastToast()).toMatchObject({ text: "No se pudieron guardar los cambios" });
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(store.savedHours.value[0]).toBeNull();
    },
  );
});
