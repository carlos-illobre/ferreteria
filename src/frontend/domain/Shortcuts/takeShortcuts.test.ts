// RF-TE-26, RF-GE-02: what the server answers never goes over what the person just changed.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Choice } from "@modules/shortcuts/shared/types";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import {
  changeShortcuts,
  forgetShortcuts,
  keepShortcuts,
  myShortcuts,
  saveChanges,
  takeShortcuts,
} from "./myShortcuts";

const old: Choice[] = [{ action: "sell.charge", keys: "Alt+J" }];
const mine: Choice[] = [{ action: "sell.charge", keys: "Alt+K" }];
const more: Choice[] = [...mine, { action: "sell.scan", keys: "Alt+Y" }];

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  forgetShortcuts();
});
afterEach(() => vi.unstubAllGlobals());

interface Pending<T> {
  promise: Promise<T>;
  answer?: (value: T) => void;
}
const pending = <T>(): Pending<T> => {
  const made: Partial<Pending<T>> = {};
  made.promise = new Promise((done) => (made.answer = done));
  return made as Pending<T>;
};
const server = (choices: Choice[]) => async (): Promise<{ choices: Choice[] }> => ({ choices });

it("with nothing changed here, the server's", async () => {
  keepShortcuts(mine);
  await takeShortcuts(server(old));
  expect(myShortcuts.value).toEqual(old);
});

it("asked before the change and answered after it, also once saved: the person's stay", async () => {
  const late = pending<{ choices: Choice[] }>();
  const taken = takeShortcuts(() => late.promise);
  changeShortcuts(mine);
  await saveChanges(async () => undefined);
  late.answer?.({ choices: old });
  await taken;
  expect(myShortcuts.value).toEqual(mine);
});

it("asked while a change is being saved, or could not be: the person's stay; once saved, the server's again", async () => {
  changeShortcuts(mine);
  await expect(saveChanges(() => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
  await takeShortcuts(server(old));
  expect(myShortcuts.value).toEqual(mine);
  const slow = pending<undefined>();
  const saving = saveChanges(() => slow.promise);
  const late = pending<{ choices: Choice[] }>();
  const taken = takeShortcuts(() => late.promise);
  slow.answer?.(undefined);
  await saving;
  late.answer?.({ choices: old });
  await taken;
  expect(myShortcuts.value).toEqual(mine);
  await takeShortcuts(server(old));
  expect(myShortcuts.value).toEqual(old);
});

it("two quick changes go one after the other, the last one with both, also after one that failed", async () => {
  const slow = pending<undefined>();
  const sent: Choice[][] = [];
  changeShortcuts(mine);
  const first = saveChanges(async (all) => {
    sent.push(all);
    await slow.promise;
    throw new Error("offline");
  });
  changeShortcuts(more);
  const second = saveChanges(async (all) => void sent.push(all));
  await Promise.resolve();
  expect(sent).toHaveLength(1);
  slow.answer?.(undefined);
  await expect(first).rejects.toThrow("offline");
  await second;
  expect(sent.at(-1)).toEqual(more);
});

it("RF-US-31: an answer that arrives once the person left is nobody's", async () => {
  const late = pending<{ choices: Choice[] }>();
  const taken = takeShortcuts(() => late.promise);
  forgetShortcuts();
  late.answer?.({ choices: old });
  await taken;
  expect(myShortcuts.value).toEqual([]);
});

it("RF-US-31: a save still waiting its turn when the person left is not sent: it would go in the next one's name", async () => {
  const slow = pending<undefined>();
  changeShortcuts(mine);
  const first = saveChanges(() => slow.promise);
  changeShortcuts(more);
  const send = vi.fn(async () => undefined);
  const second = saveChanges(send);
  forgetShortcuts();
  slow.answer?.(undefined);
  await Promise.all([first, second]);
  expect(send).not.toHaveBeenCalled();
  // Whoever comes in next saves theirs.
  changeShortcuts(old);
  await saveChanges(send);
  expect(send).toHaveBeenCalledExactlyOnceWith(old);
});
