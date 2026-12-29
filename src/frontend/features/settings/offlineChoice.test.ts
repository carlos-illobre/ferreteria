// CU-25 RF-SC-02: the switch of selling without internet: what it says, and that the device follows what the server answers.
import { afterEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./mocks/api";
import { chooseOffline } from "./chooseOffline";
import { offlineDetail, type OfflineFacts } from "./offlineDetail";

vi.mock("./mocks/api", { spy: true });
const keep = vi.spyOn(offlineDevice, "keep").mockResolvedValue();
afterEach(() => vi.clearAllMocks());

const heard = new Date("2026-12-16T13:40:00.000Z");
const facts: OfflineFacts = { isOn: true, isReady: true, isCut: false, heard, isToday: true };

it.each([
  [{}, "Lista en esta compu, con los datos de hoy, 10:40."],
  [{ isToday: false }, "Lista en esta compu, con los datos de ayer, 10:40."],
  [{ isReady: false }, "Preparando esta compu…"],
  [{ isReady: false, isCut: true }, "Necesita internet para prepararse."],
  [{ isOn: false }, "Apagado: en un corte se vende en papel."],
])("%j says «%s»", (now, text) => expect(offlineDetail({ ...facts, ...now })).toBe(text));

it("RF-SC-02: the device follows what the server says from then on", async () => {
  await chooseOffline(false);
  expect(keep).toHaveBeenCalledWith(expect.objectContaining({ offline: { isOn: false, hours: 12 } }));
});

it("RF-GE-02: without the server nothing changes, and it can be tried again", async () => {
  vi.mocked(api.saveOffline).mockRejectedValueOnce(httpFailure("offline"));
  await chooseOffline(false);
  expect(keep).not.toHaveBeenCalled();
  expect(lastToast()?.text).toBe("No se pudo guardar el cambio");
  expect(await lastToast()?.failure?.onRetry()).toBe(true);
  expect(keep).toHaveBeenCalledOnce();
});
