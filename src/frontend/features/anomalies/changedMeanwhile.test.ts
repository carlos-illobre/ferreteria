// RV-1 (RF-SC-16, RF-AN-02): the server says the anomaly is no longer as the person saw it: the list loads again and says why;
// nothing says «Revisada recién» nor offers to try again.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { HttpError } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { byId, loaded } from "./anomaliesTestStore";
import * as api from "./api";

vi.mock("./mocks/api", { spy: true });

const failure = (code: string, status = 409): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message: "x" });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

const texts = (): string[] => toastList.value.map(({ text }) => String(text));

it.each([
  ["sale_still_stopped", "No se registró: hay otro motivo para revisar"],
  ["anomaly_not_open", "Otra persona ya la había revisado"],
])("%s", async (code, text) => {
  const store = await loaded();
  const open = openAnomalyCount.value;
  vi.mocked(api.resolveAnomaly).mockRejectedValueOnce(failure(code));
  vi.mocked(api.listAnomalies).mockClear();
  store.resolve(byId(store, "a1"), "main", "");
  expect(byId(store, "a1").review).not.toBeNull();
  await vi.advanceTimersByTimeAsync(5000);
  expect(byId(store, "a1").review).toBeNull();
  expect(api.listAnomalies).toHaveBeenCalledOnce();
  expect(openAnomalyCount.value).toBe(open);
  expect(texts()).toEqual([text]);
  expect(toastList.value[0]?.failure).toBeUndefined();
});

it("found when trying again: the notice of the first try goes too", async () => {
  const store = await loaded();
  vi.mocked(api.resolveAnomaly).mockRejectedValueOnce(failure("internal", 500));
  store.resolve(byId(store, "a1"), "main", "");
  await vi.advanceTimersByTimeAsync(5000);
  const notice = toastList.value.find(({ failure: failed }) => failed);
  vi.mocked(api.resolveAnomaly).mockRejectedValueOnce(failure("anomaly_not_open"));
  await notice?.failure?.onRetry();
  expect(texts()).toEqual(["Otra persona ya la había revisado"]);
});

it("RF-SC-16: the reasons in sight go with the decision", async () => {
  const store = await loaded();
  store.resolve({ ...byId(store, "a1"), seen: ["not_for_sale"] }, "main", "");
  await vi.advanceTimersByTimeAsync(5000);
  expect(vi.mocked(api.resolveAnomaly).mock.calls[0]?.[0]).toMatchObject({ seen: ["not_for_sale"] });
});
