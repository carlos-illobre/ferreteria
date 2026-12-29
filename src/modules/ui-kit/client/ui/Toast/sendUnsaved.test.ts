// RF-GE-05 (S11 NEW-18, NEW-20): what is not saved, for whoever leaves: what had failed is never sent on its own, only the one
// the person says, with its same key; and each says whether it was not saved, nobody knows, or it is on its way.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { dropOne, dropUnsaved, retriesEnded, retryOne, unsaved } from "./sendUnsaved";
import { countSaving } from "./countSaving";
import { saveOrRetry } from "./saveOrRetry";
import { stoppedSaves } from "./stoppedSaves";
import { sendWaiting } from "./sendWaiting";
import { sendWithUndo } from "./sendWithUndo";
import { showFailure } from "./showFailure";
import { showToast } from "./showToast";
import { toastList } from "./toastList";
import { toastSettings } from "./toastSettings";

const send = vi.fn<(key: string) => Promise<unknown>>();
const charge = (): void =>
  sendWithUndo({
    ...{ toast: { text: "Cobrado" }, send, undo: vi.fn(), kind: "sale" },
    ...{ failedText: "No se pudo guardar el cobro", savedText: "Se guardó el cobro" },
  });
const states = (): (string | undefined)[] => unsaved().map(({ state }) => state);

beforeEach(() => {
  toastSettings.reachOf = (error) => (error as Error).message as "refused";
});
afterEach(() => {
  dropUnsaved();
  toastSettings.reachOf = () => "refused";
  toastList.value = [];
  vi.resetAllMocks();
});

it("S11 NEW-18: leaving does not send again what had failed; the person does, one by one, or discards it", async () => {
  send.mockRejectedValue(new Error("refused"));
  charge();
  charge();
  await sendWaiting();
  showToast({ text: "Otra cosa" });
  showFailure({ text: "No se pudo cargar", retriedText: "", isLoad: true, onRetry: async () => true });
  await sendWaiting();
  expect(send).toHaveBeenCalledTimes(2);
  expect(unsaved()).toMatchObject([
    { text: "No se pudo guardar el cobro", kind: "sale", state: "failed" },
    { state: "failed" },
  ]);
  const [one, other] = unsaved().map(({ id }) => id) as [string, string];
  await retryOne(one);
  expect(states()).toEqual(["failed", "failed"]);
  send.mockResolvedValue({});
  const sent = [retryOne(one), retryOne(one)];
  expect(states()).toEqual(["waiting", "failed"]);
  await Promise.all([...sent, retriesEnded()]);
  dropOne(other);
  expect(unsaved()).toEqual([]);
  // Twice tapped, once sent; always with its key.
  expect(send).toHaveBeenCalledTimes(4);
  expect(new Set(send.mock.calls.map(([key]) => key)).size).toBe(2);
  await retryOne(one);
  expect(send).toHaveBeenCalledTimes(4);
});

it("S11 NEW-20: once it may have been saved, only an answer of the server says it was not", async () => {
  send.mockRejectedValueOnce(new Error("unknown"));
  charge();
  await sendWaiting();
  const id = String(unsaved()[0]?.id);
  expect(states()).toEqual(["unsure"]);
  // It never left this time: it says nothing of the one before.
  send.mockRejectedValueOnce(new Error("unsent"));
  await retryOne(id);
  expect(states()).toEqual(["unsure"]);
  send.mockRejectedValueOnce(new Error("refused"));
  await retryOne(id);
  expect(states()).toEqual(["failed"]);
});

it("S11 S-2: a save without «Deshacer» counts from the start until it is saved, or its notice is up", async () => {
  const holdWhile = vi.fn();
  toastSettings.holdWhile = holdWhile;
  let answer = (): void => undefined;
  const texts = { text: "No se pudo guardar el pedido", retriedText: "Se guardó" };
  const saved = saveOrRetry(() => new Promise<void>((resolve) => (answer = resolve)), texts);
  expect(unsaved()).toMatchObject([{ text: "No se pudo guardar el pedido", state: "waiting" }]);
  expect(holdWhile).toHaveBeenCalledOnce();
  const all = sendWaiting();
  answer();
  await Promise.all([saved, all]);
  expect(unsaved()).toEqual([]);
  const failing = saveOrRetry(() => Promise.reject(new Error("refused")), texts);
  await sendWaiting();
  expect(states()).toEqual(["failed"]);
  await failing;
  toastSettings.holdWhile = () => undefined;
});

it("S11 S-2: whatever comes of it, it no longer counts, and the failure is its caller's", async () => {
  await expect(countSaving({ text: "x" }, Promise.reject(new Error("no")))).rejects.toThrow("no");
  expect(unsaved()).toEqual([]);
});

it("S11 S-1: what still waits for its «Deshacer» counts too", () => {
  charge();
  expect(unsaved()).toMatchObject([{ text: "No se pudo guardar el cobro", kind: "sale", state: "waiting" }]);
});

it("S11 S-1: what stopped on its screen is not saved while the screen has it; it is not sent from anywhere else", async () => {
  let isThere = true;
  stoppedSaves.set("one", { text: "No se pudo guardar el cobro", kind: "sale", isThere: () => isThere });
  await retryOne("one");
  expect(states()).toEqual(["failed"]);
  isThere = false;
  expect(unsaved()).toEqual([]);
  isThere = true;
  dropOne("one");
  expect(unsaved()).toEqual([]);
});

it("S11 S-2: tried again from its own notice it is on its way, and once saved it no longer counts, though it still says so", async () => {
  const answer: { now?: (isSaved: boolean) => void } = {};
  const onRetry = vi.fn(() => new Promise<boolean>((resolve) => (answer.now = resolve)));
  showFailure({ text: "No se pudo guardar el cobro", retriedText: "Se guardó", onRetry });
  const failure = toastList.value[0]?.failure;
  const [one, other] = [failure?.onRetry(), failure?.onRetry()];
  expect(states()).toEqual(["waiting"]);
  answer.now?.(true);
  expect(await Promise.all([one, other])).toEqual([true, true]);
  expect(onRetry).toHaveBeenCalledOnce();
  expect([unsaved(), toastList.value.length]).toEqual([[], 1]);
});
