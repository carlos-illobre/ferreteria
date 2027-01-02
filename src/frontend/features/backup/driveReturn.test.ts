// ADR-0048 §3, CU-20 «conectar Google Drive»: back from Google (?drive=<result>), the screen says it once and the
// result leaves the address.
import { afterEach, describe, expect, it, vi } from "vitest";
import { readDriveReturn, shownDriveReturn } from "./driveReturn";

const replaceState = vi.fn();
const backFromGoogle = (query: string): void => {
  vi.stubGlobal("location", { href: `https://ejemplo.com/admin${query}` });
  vi.stubGlobal("history", { state: null, replaceState });
};

afterEach(() => {
  vi.unstubAllGlobals();
  replaceState.mockClear();
});

describe("readDriveReturn", () => {
  it.each(["connected", "otherAccount", "sameAccount", "noPlace", "notConnected"])(
    "CU-20: «%s» is read and leaves the address",
    (result) => {
      backFromGoogle(`?drive=${result}&tab=1`);
      expect(readDriveReturn()).toBe(result);
      expect(String(replaceState.mock.calls[0]?.[2])).toBe("https://ejemplo.com/admin?tab=1");
    },
  );

  it.each(["", "?drive=other"])("CU-20: «%s» is not a way back from Google", (query) => {
    backFromGoogle(query);
    expect(readDriveReturn()).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe("shownDriveReturn", () => {
  it.each([
    ["connected", "connected", "connected"],
    ["connected", "disconnected", null],
    ["connected", "noCopies", null],
    ["otherAccount", "disconnected", "otherAccount"],
    ["notConnected", "disconnected", "notConnected"],
    ["otherAccount", "connected", "otherAccount"],
    ["notConnected", "noCopies", null],
    ["otherAccount", "unconfigured", null],
    [null, "connected", null],
  ] as const)("S7 UI-7 RF-CF-23: «%s» with Drive %s shows %s", (result, connection, shown) => {
    expect(shownDriveReturn(result, connection)).toBe(shown);
  });
});
