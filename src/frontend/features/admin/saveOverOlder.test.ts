// CU-02 RF-CF-02 RF-GE-02: «Reintentar» never puts an old value over a newer one, saved since then in this visit to the screen
// or in another.
import { httpFailure } from "@lib/http/httpFailure";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as api from "./api";
import { loadAdmin } from "./loadAdmin";
import { changeAll, failureTexts, inForce, retry, startServer, stopServer } from "./savingFixtures";

vi.mock("./mocks/api", { spy: true });

beforeEach(startServer);
afterEach(stopServer);

const undoLast = (): void =>
  toastList.value
    .filter(({ onUndo }) => onUndo)
    .at(-1)
    ?.onUndo?.();
// The first visit: a markup that could not be saved; the person leaves the tab.
const failOnce = async (): Promise<void> => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  await store.save();
};

it("RF-CF-02: back on the screen, another markup saved: «Reintentar» of the first visit is gone", async () => {
  await failOnce();
  const again = await loadAdmin();
  again.type("pcts0", "400");
  await again.save();
  await retry();
  expect([failureTexts(), inForce.values.pcts0]).toEqual([[], 400]);
});

it("RF-CF-02: Horario del local, saved after, leaves the notice of the parameters", async () => {
  await failOnce();
  const hours = await loadAdmin();
  hours.setDayOpen(0, false);
  await hours.save();
  expect(failureTexts()).toEqual(["No se pudieron guardar los cambios"]);
  expect([await retry(), inForce.values.pcts0]).toEqual([true, 350]);
});

it("RF-CF-02: a «Deshacer» that failed never goes over what was saved after it, in any part", async () => {
  const store = await loadAdmin();
  changeAll(store);
  await store.save();
  for (const save of [api.saveParams, api.saveShopHours, api.savePublicData])
    vi.mocked(save).mockRejectedValueOnce(httpFailure("offline"));
  undoLast();
  await vi.waitFor(() => expect(failureTexts()).toHaveLength(3));
  const again = await loadAdmin();
  again.type("pcts0", "400");
  again.typePublic("contactEmail", "tercera@ejemplo.com");
  again.setDayOpen(0, false);
  await again.save();
  expect([failureTexts(), inForce.values.pcts0, inForce.hours[0]]).toEqual([[], 400, null]);
});

it("RF-CF-02: of a «Deshacer» that failed, only the values not saved since are sent", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  store.type("round", "500");
  await store.save();
  vi.mocked(api.saveParams).mockRejectedValueOnce(httpFailure("offline"));
  undoLast();
  await vi.waitFor(() => expect(failureTexts()).toHaveLength(1));
  store.type("pcts0", "400");
  await store.save();
  expect(await retry()).toBe(true);
  expect(inForce.values).toMatchObject({ pcts0: 400, round: 1000 });
});

it("RF-CF-02: a «Deshacer» still on its way that fails after a newer value was saved says nothing", async () => {
  const store = await loadAdmin();
  store.type("pcts0", "350");
  await store.save();
  let fail = (): void => {};
  vi.mocked(api.saveParams).mockImplementationOnce(
    () => new Promise((_, reject) => (fail = () => reject(httpFailure("offline")))),
  );
  undoLast();
  store.type("pcts0", "400");
  await store.save();
  fail();
  await new Promise((resolve) => setTimeout(resolve));
  expect([failureTexts(), inForce.values.pcts0]).toEqual([[], 400]);
});
