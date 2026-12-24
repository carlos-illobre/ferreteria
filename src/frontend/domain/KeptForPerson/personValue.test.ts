// RNF-29 RF-GE-04 RF-US-10 (S6 UI-2, UI-4): what this tab keeps for a person carries whose it is: it comes back only
// to that same person, once the server said they are in; another account never sees it, and nothing is kept after
// leaving. The person's own work comes back to them after a reload.
import { effect, signal } from "@preact/signals";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { accountMark } from "./accountMark";
import { personValue } from "./personValue";
import { whoIsIn } from "./whoIsIn";

const KEY = "ferrebress-sale";
const first = accountMark("usuario1@ejemplo.com");
const ninth = accountMark("usuario9@ejemplo.com");

beforeEach(() => {
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
  whoIsIn.value = first;
});
afterEach(() => {
  vi.unstubAllGlobals();
  whoIsIn.value = null;
});

describe("personValue", () => {
  it("RF-GE-04 RF-US-10: the same person, after a reload, gets back what they left", () => {
    personValue.write(KEY, "{}");
    expect(personValue.read(KEY)).toBe("{}");
    expect(sessionValue.read(KEY)).not.toContain("usuario1");
  });

  it("S6 UI-2: another account in the tab never reads it, and it is forgotten", () => {
    personValue.write(KEY, "{}");
    whoIsIn.value = ninth;
    expect(personValue.read(KEY)).toBeNull();
    whoIsIn.value = first;
    expect(personValue.read(KEY)).toBeNull();
  });

  it("S6 UI-2: until the server said who is in, nothing comes back, and nothing is lost for that person", () => {
    personValue.write(KEY, "{}");
    whoIsIn.value = null;
    expect(personValue.read(KEY)).toBeNull();
    whoIsIn.value = first;
    expect(personValue.read(KEY)).toBe("{}");
  });

  it("S6 UI-4: after leaving nothing is kept any more; forgetting still works", () => {
    personValue.write(KEY, "{}");
    whoIsIn.value = null;
    personValue.write(KEY, "[1]");
    personValue.write(KEY, null);
    whoIsIn.value = first;
    expect(personValue.read(KEY)).toBeNull();
    whoIsIn.value = null;
    personValue.write(KEY, "[1]");
    expect(sessionValue.read(KEY)).toBeNull();
  });

  it("S6 UI-2: something kept the old way, without whose it is, or broken, is nobody's: it is forgotten", () => {
    for (const old of ["{}", "not json", JSON.stringify({ who: 1, value: "{}" })]) {
      sessionValue.write(KEY, old);
      expect(personValue.read(KEY)).toBeNull();
      expect(sessionValue.read(KEY)).toBeNull();
    }
  });

  it("S6 UI-4: a screen that keeps something as it changes does not keep it again for the next account", () => {
    const sale = signal("[1]");
    const stop = effect(() => personValue.write(KEY, sale.value));
    personValue.write(KEY, null);
    whoIsIn.value = null;
    whoIsIn.value = ninth;
    expect(personValue.read(KEY)).toBeNull();
    stop();
  });
});
