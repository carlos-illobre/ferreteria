// RF-CF-01, ADR-0031 §7: the preferences come from the server when the app starts and each change goes back to
// it; the device's copy covers the first frame and the times the server cannot answer.
import { httpFailure } from "@lib/http/httpFailure";
import { signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Preferences } from "@shared/settings/types";
import * as api from "./api";
import { syncPreferences, type PreferencesLook } from "./syncPreferences";

vi.mock("./mocks/api", { spy: true });

const fakeLook = (): PreferencesLook => {
  const look = {
    chosenMode: signal<"light" | "dark" | null>(null),
    palette: signal<"lavender" | "clay" | "steel" | "forest">("lavender"),
    isMotionOn: signal(true),
    apply: vi.fn(
      (choice: {
        mode: "light" | "dark" | null;
        palette: typeof look.palette.value;
        isMotionOn: boolean;
      }) => {
        look.chosenMode.value = choice.mode;
        look.palette.value = choice.palette;
        look.isMotionOn.value = choice.isMotionOn;
      },
    ),
  };
  return look;
};
const forestDark: Preferences = { isMotionOn: false, palette: "forest", colorMode: "dark" };

afterEach(() => vi.clearAllMocks());

describe("syncPreferences", () => {
  it("ADR-0031 §7: the user's saved preferences replace the device's when the app starts", async () => {
    vi.mocked(api.getPreferences).mockResolvedValueOnce(forestDark);
    const look = fakeLook();
    const stop = await syncPreferences(look);
    expect(look.apply).toHaveBeenCalledWith({ mode: "dark", palette: "forest", isMotionOn: false });
    expect(api.savePreferences).not.toHaveBeenCalled();
    stop();
  });

  it("ADR-0031 §7: a user who never chose keeps the device's look, and nothing is saved for them", async () => {
    const look = fakeLook();
    const stop = await syncPreferences(look);
    expect(look.apply).not.toHaveBeenCalled();
    expect(api.savePreferences).not.toHaveBeenCalled();
    stop();
  });

  it("RF-CF-01: a palette or animations change leaves the mode unset: each device follows its system", async () => {
    const look = fakeLook();
    const stop = await syncPreferences(look);
    look.palette.value = "clay";
    look.isMotionOn.value = false;
    expect(vi.mocked(api.savePreferences).mock.calls.map(([saved]) => saved)).toEqual([
      { isMotionOn: true, palette: "clay", colorMode: null },
      { isMotionOn: false, palette: "clay", colorMode: null },
    ]);
    stop();
  });

  it("RF-CF-01: tapping the sun and moon saves the mode", async () => {
    const look = fakeLook();
    const stop = await syncPreferences(look);
    look.chosenMode.value = "dark";
    expect(api.savePreferences).toHaveBeenLastCalledWith({
      isMotionOn: true,
      palette: "lavender",
      colorMode: "dark",
    });
    stop();
  });

  it("ADR-0031 §7: saved preferences without a mode keep this device following its system", async () => {
    vi.mocked(api.getPreferences).mockResolvedValueOnce({ ...forestDark, colorMode: null });
    const look = fakeLook();
    const stop = await syncPreferences(look);
    expect(look.apply).toHaveBeenCalledWith({ mode: null, palette: "forest", isMotionOn: false });
    stop();
  });

  it.each([
    ["the rest comes from the server", forestDark, { isMotionOn: false, palette: "clay", colorMode: "dark" }],
    ["nothing was saved before", null, { isMotionOn: true, palette: "clay", colorMode: null }],
  ] as const)(
    "RF-CF-01: what is chosen before the server answers stays and is saved: %s",
    async (_, saved, all) => {
      let answer: (saved: Preferences | null) => void = () => undefined;
      vi.mocked(api.getPreferences).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
      const look = fakeLook();
      const syncing = syncPreferences(look);
      look.palette.value = "clay";
      answer(saved);
      const stop = await syncing;
      expect(look.palette.value).toBe("clay");
      expect(vi.mocked(api.savePreferences).mock.calls).toEqual([[all]]);
      stop();
    },
  );

  it.each(["offline", "sessionExpired", "loadFailed"] as const)(
    "ADR-0031 §7: when the preferences cannot load (%s) the device's copy stays",
    async (kind) => {
      vi.mocked(api.getPreferences).mockRejectedValueOnce(httpFailure(kind));
      const look = fakeLook();
      const stop = await syncPreferences(look);
      expect(look.apply).not.toHaveBeenCalled();
      stop();
    },
  );

  it.each(["offline", "sessionExpired", "saveFailed"] as const)(
    "RF-CF-01: a change that cannot be saved (%s) stays on the device, and the next one saves all three",
    async (kind) => {
      vi.mocked(api.savePreferences).mockRejectedValueOnce(httpFailure(kind));
      const look = fakeLook();
      const stop = await syncPreferences(look);
      look.palette.value = "steel";
      await Promise.resolve();
      look.isMotionOn.value = false;
      expect(look.palette.value).toBe("steel");
      expect(api.savePreferences).toHaveBeenLastCalledWith({
        isMotionOn: false,
        palette: "steel",
        colorMode: null,
      });
      stop();
    },
  );
});
