// CU-02 RF-CF-02 RF-CF-04 RF-GE-02 RF-GE-13: saving several values at once when something goes wrong or changes meanwhile.
import { httpFailure } from "@lib/http/httpFailure";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { initialShopHours } from "@shared/shopHours/shopHours";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as api from "./api";
import { loadAdmin } from "./loadAdmin";
import { changeAll, failureTexts, inForce, retry, startServer, stopServer, typedNow } from "./savingFixtures";

vi.mock("./mocks/api", { spy: true });

beforeEach(startServer);
afterEach(stopServer);

it("RF-GE-13: what is typed while the save is on its way is kept", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  const saving = store.save();
  store.type("late", "9");
  await saving;
  expect(store.typed.value.late).toBe("9");
});

it("RF-GE-14: «Reintentar» with something not valid typed meanwhile does not wipe it", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
  store.type("late", "-4");
  await retry();
  expect(store.typed.value.late).toBe("-4");
});

it("RF-CF-04: a day somebody else changed meanwhile is not put back when another day is saved", async () => {
  const [mine, other] = [await loadAdmin(), await loadAdmin()];
  other.stepDayTime(0, "opens", -1);
  await other.save();
  mine.stepDayTime(1, "opens", -1);
  await mine.save();
  const early = { opens: 510, closes: 1020 };
  expect(vi.mocked(api.saveShopHours).mock.calls).toEqual([
    [[{ day: 0, opening: early }]],
    [[{ day: 1, opening: early }]],
  ]);
  expect(mine.typedHours.value.slice(0, 2)).toEqual([early, early]);
  expect(mine.pendingCount.value).toBe(0);
});

it("RF-GE-02: the notice says only what was not saved, and «Reintentar» sends only that", async () => {
  const store = await loadAdmin();
  changeAll(store);
  vi.mocked(api.savePublicData).mockRejectedValue(httpFailure("offline"));
  vi.mocked(api.saveShopHours).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
  expect(failureTexts()).toEqual([
    "Quedó sin guardar: el horario del local y los datos públicos. Lo demás se guardó.",
  ]);
  expect([store.pendingCount.value, store.saved.value.pcts0]).toEqual([2, 350]);
  expect(await retry()).toBe(false);
  expect(failureTexts()).toEqual(["Quedó sin guardar: los datos públicos. Lo demás se guardó."]);
  expect(await retry()).toBe(false);
  expect(failureTexts()).toHaveLength(1);
  expect(api.saveParams).toHaveBeenCalledTimes(1);
  expect(api.saveShopHours).toHaveBeenCalledTimes(2);
});

it("RF-GE-13: every field written in again while the save is on its way keeps it, to be saved", async () => {
  const store = await loadAdmin();
  changeAll(store);
  const saving = store.save();
  store.type("pcts0", "360");
  store.typePublic("contactEmail", "tercera@ejemplo.com");
  store.stepDayTime(0, "opens", 1);
  await saving;
  expect(typedNow(store)).toEqual(["360", "tercera@ejemplo.com", { opens: 570, closes: 1020 }]);
  expect([store.pendingCount.value, inForce.values.pcts0]).toEqual([3, 350]);
});

it("RF-CF-02: «Deshacer» of several says which one did not go back, and keeps what was typed after", async () => {
  const store = await loadAdmin();
  changeAll(store);
  await store.save();
  store.type("late", "9");
  vi.mocked(api.savePublicData).mockRejectedValueOnce(httpFailure("offline"));
  toastList.value.find(({ onUndo }) => onUndo)?.onUndo?.();
  expect(typedNow(store)).toEqual(["300", "usuario1@ejemplo.com", initialShopHours[0]]);
  await vi.waitFor(() =>
    expect(failureTexts()).toEqual(["No se pudieron volver los valores de antes (los datos públicos)"]),
  );
  expect([inForce.values.pcts0, inForce.hours, store.typed.value.late]).toEqual([300, initialShopHours, "9"]);
});
