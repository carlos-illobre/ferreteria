// RF-SC-02 RF-SC-03 RF-SC-11: the choice of who was last in, on this device; and how close the limit is.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { hoursGone } from "./hoursGone";
import { isCutHere } from "./isCutHere";
import { offlineLimit } from "./offlineLimit";
import { offlineSwitch, offlineSwitchKey } from "./offlineSwitch";
import { serverContact } from "./serverContact";

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubEnv("VITE_OFFLINE", "1");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("RF-SC-03: off until the server says it, and in a build without it whatever is kept", () => {
  expect([offlineSwitch.isOn(), offlineSwitch.hours()]).toEqual([false, 12]);
  offlineSwitch.keep({ isOn: true, hours: 5 });
  expect([offlineSwitch.isOn(), offlineSwitch.hours()]).toEqual([true, 5]);
  vi.stubEnv("VITE_OFFLINE", "");
  expect(offlineSwitch.isOn()).toBe(false);
});

it.each(["on", '{"isOn":true,"hours":900}', '{"isOn":"yes","hours":3}', "null"])(
  "what is written by hand (%s) is off",
  (kept) => {
    localValue.write(offlineSwitchKey, kept);
    expect([offlineSwitch.isOn(), offlineSwitch.hours()]).toEqual([false, 12]);
  },
);

it("RF-SC-01: what needs internet is off only in a cut of a device that goes on", () => {
  serverContact.onSilence();
  expect(isCutHere()).toBe(false);
  offlineSwitch.keep({ isOn: true, hours: 12 });
  expect(isCutHere()).toBe(true);
  serverContact.onAnswer(null);
  expect(isCutHere()).toBe(false);
});

it("RF-SC-11: far, in its last hour and past it, by the hours of Administración", () => {
  vi.useFakeTimers();
  offlineSwitch.keep({ isOn: true, hours: 5 });
  serverContact.onAnswer(new Date().toUTCString());
  const after = (hours: number): string => {
    vi.advanceTimersByTime(hours * 60 * 60 * 1000);
    return offlineLimit.check();
  };
  expect([after(3.5), after(1), after(1)]).toEqual(["far", "near", "over"]);
  expect([hoursGone(5), hoursGone(1), hoursGone(1.5)]).toEqual([
    ...["Pasaron 5 horas", "Pasó 1 hora", "Pasaron 1,5 horas"],
  ]);
});

it("RF-SC-11: a tab that never heard the server does not know since when: neither far nor 12 hours", async () => {
  vi.resetModules();
  const fresh = await import("./offlineLimit");
  expect(fresh.offlineLimit.check()).toBe("unknown");
});
