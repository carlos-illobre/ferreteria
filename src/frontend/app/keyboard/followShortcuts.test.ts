// RF-TE-26, RF-US-31 (ADR-0058 §5): the person's keys follow who is in.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { keepShortcuts, myShortcuts } from "@domain/Shortcuts/myShortcuts";
import * as api from "@features/shortcuts/api";
import { httpFailure } from "@lib/http/httpFailure";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { followShortcuts } from "./followShortcuts";

vi.mock("@features/shortcuts/mocks/api", { spy: true });

const kept = [{ action: "sell.charge", keys: "Alt+K" }];
const saved = [{ action: "sell.charge", keys: "Alt+J" }];
let stop = (): void => undefined;

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.mocked(api.getShortcuts).mockReset().mockResolvedValue({ choices: saved });
  keepShortcuts(kept);
  whoIsIn.value = null;
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

it("RF-TE-26: the device's copy until the server says who is in; then, the server's", async () => {
  myShortcuts.value = [];
  stop = followShortcuts();
  expect(myShortcuts.value).toEqual(kept);
  expect(api.getShortcuts).not.toHaveBeenCalled();
  whoIsIn.value = "one";
  await vi.waitFor(() => expect(myShortcuts.value).toEqual(saved));
});

it("RF-TE-26: without an answer the copy stays", async () => {
  vi.mocked(api.getShortcuts).mockRejectedValue(httpFailure("offline"));
  stop = followShortcuts();
  whoIsIn.value = "one";
  await Promise.resolve();
  expect(myShortcuts.value).toEqual(kept);
});

it("RF-US-31: an answer that arrives when somebody else is in is nobody's", async () => {
  let answer: (shortcuts: { choices: typeof saved }) => void = () => undefined;
  vi.mocked(api.getShortcuts).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  stop = followShortcuts();
  whoIsIn.value = "one";
  whoIsIn.value = null;
  answer({ choices: saved });
  await Promise.resolve();
  await Promise.resolve();
  expect(myShortcuts.value).toEqual(kept);
});
