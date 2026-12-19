// RF-US-14: every key under the build's own prefix, so «Empezar de nuevo» forgets only this app's keys and never
// those of the other sites that share the origin; without storage nothing breaks.
import { afterEach, describe, expect, it, vi } from "vitest";
import { localValue } from "./localValue";
import { sessionValue } from "./sessionValue";

// A Storage in memory, with whatever another site of the same origin left there: like the browser's, its keys are
// its own properties and its methods are not.
const fakeArea = (name: "localStorage" | "sessionStorage"): Record<string, string> => {
  const area: Record<string, string> = {};
  Object.defineProperties(area, {
    getItem: { value: (key: string) => area[key] ?? null },
    setItem: { value: (key: string, value: string) => void (area[key] = value) },
    removeItem: { value: (key: string) => Reflect.deleteProperty(area, key) },
  });
  area["other-site-key"] = "theirs";
  vi.stubGlobal(name, area);
  return area;
};

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["localStorage", localValue],
  ["sessionStorage", sessionValue],
] as const)("%s", (name, value) => {
  it("RF-US-14: keeps each key under the build's prefix and reads it back", () => {
    const kept = fakeArea(name);
    value.write("ui-mode", "dark");
    expect(kept["/|ui-mode"]).toBe("dark");
    expect(value.read("ui-mode")).toBe("dark");
    value.write("ui-mode", null);
    expect(value.read("ui-mode")).toBeNull();
  });

  it("RF-US-14: forgets every key of this build and none of another site's", () => {
    const kept = fakeArea(name);
    value.write("ui-mode", "dark");
    value.write("frame-more", "1");
    value.forgetAll();
    expect(Object.entries(kept)).toEqual([["other-site-key", "theirs"]]);
  });

  it("RF-US-14: without storage, it reads nothing and nothing breaks", () => {
    vi.stubGlobal(name, undefined);
    value.write("ui-mode", "dark");
    value.forgetAll();
    expect(value.read("ui-mode")).toBeNull();
  });
});
