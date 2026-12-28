// RF-US-14: every key under the build's own prefix, so «Empezar de nuevo» forgets only this app's keys and never
// those of the other sites that share the origin; without storage nothing breaks.
import { afterEach, describe, expect, it, vi } from "vitest";
import { localValue } from "./localValue";
import { memoryStorage } from "./memoryStorage";
import { sessionValue } from "./sessionValue";

// A Storage in memory with what another site of the same origin left there.
const fakeArea = (name: "localStorage" | "sessionStorage"): Storage => {
  const area = memoryStorage({ length: 0 } as Storage);
  area.setItem("other-site-key", "theirs");
  vi.stubGlobal(name, area);
  return area;
};

const entries = (area: Storage): [string, string | null][] =>
  Array.from({ length: area.length }, (_, index) => String(area.key(index))).map((key) => [
    key,
    area.getItem(key),
  ]);

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["localStorage", localValue],
  ["sessionStorage", sessionValue],
] as const)("%s", (name, value) => {
  it("RF-US-14: keeps each key under the build's prefix and reads it back", () => {
    const area = fakeArea(name);
    value.write("ui-mode", "dark");
    expect(area.getItem("/|ui-mode")).toBe("dark");
    expect(value.read("ui-mode")).toBe("dark");
    value.write("ui-mode", null);
    expect(value.read("ui-mode")).toBeNull();
  });

  it("RF-US-14: forgets every key of this build and none of another site's", () => {
    const area = fakeArea(name);
    value.write("ui-mode", "dark");
    value.write("frame-more", "1");
    value.forgetAll();
    expect(entries(area)).toEqual([["other-site-key", "theirs"]]);
  });

  it("S11 NEW-7: finds this build's keys that start so, without its prefix", () => {
    fakeArea(name).setItem("/ramas/x/|unsent|3", "another build's");
    value.write("unsent|1", "a");
    value.write("ui-mode", "dark");
    expect(value.keysOf("unsent|")).toEqual(["unsent|1"]);
  });

  it("RF-US-14: without storage, it reads nothing and nothing breaks", () => {
    vi.stubGlobal(name, undefined);
    value.write("ui-mode", "dark");
    value.forgetAll();
    expect([value.read("ui-mode"), value.keysOf("")]).toEqual([null, []]);
  });
});
