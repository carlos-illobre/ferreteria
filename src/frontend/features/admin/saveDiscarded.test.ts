// CU-02 RF-CF-02 RF-GE-02: «Descartar», or another «Guardar cambios», with a save on its way or one that failed.
import { httpFailure } from "@lib/http/httpFailure";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as api from "./api";
import { loadAdmin } from "./loadAdmin";
import {
  changeAll,
  failureTexts,
  inForce,
  initials,
  retry,
  startServer,
  stopServer,
  typedNow,
} from "./savingFixtures";

vi.mock("./mocks/api", { spy: true });

beforeEach(startServer);
afterEach(stopServer);

it("RF-CF-02: with the email not saved, the markup that was saved is not shown as pending nor discarded to the old one", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  store.typePublic("contactEmail", "otra@ejemplo.com");
  vi.mocked(api.savePublicData).mockRejectedValueOnce(httpFailure("saveFailed"));
  await store.save();
  expect(inForce.values.pcts0).toBe(350);
  store.discard();
  expect(store.typed.value.pcts0).toBe("350");
});

it("RF-GE-02: «Reintentar» after «Descartar» does not say it saved what it did not send", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
  store.discard();
  expect([await retry(), inForce.values.pcts0]).not.toEqual([true, initials.pcts0]);
});

it("RF-GE-13: discarded while it is on its way, the fields show what was saved, with nothing pending", async () => {
  const store = await loadAdmin();
  changeAll(store);
  const saving = store.save();
  store.discard();
  await saving;
  expect(typedNow(store)).toEqual(["350", "otra@ejemplo.com", null]);
  expect(store.pendingCount.value).toBe(0);
});

it("RF-GE-02: discarded while it is on its way, one that fails leaves nothing to try again", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  const saving = store.save();
  store.discard();
  await saving;
  expect([failureTexts(), store.typed.value.pcts0]).toEqual([[], "300"]);
});

it("RF-GE-02: «Descartar» takes the notice away", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
  expect(failureTexts()).toEqual(["No se pudieron guardar los cambios"]);
  store.discard();
  expect(failureTexts()).toEqual([]);
});

it("RF-CF-02: another «Guardar cambios» takes the notice of the one before: its old markup is never sent over the new", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
  store.type("pcts0", "400");
  await store.save();
  expect([failureTexts(), inForce.values.pcts0]).toEqual([[], 400]);
});

it("RF-GE-02: discarded during «Reintentar», what fails again is not offered again", async () => {
  const store = await loadAdmin();
  changeAll(store);
  vi.mocked(api.savePublicData).mockRejectedValue(httpFailure("offline"));
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
  const retrying = retry();
  store.discard();
  expect(await retrying).toBe(false);
  expect([failureTexts(), store.pendingCount.value]).toEqual([[], 0]);
});
