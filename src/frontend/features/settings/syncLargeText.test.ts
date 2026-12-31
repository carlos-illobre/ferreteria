// RF-CF-28: «Letra grande» goes with the person's account, as the rest of how the app looks.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "./api";
import { fakeLook } from "./fakeLook";
import { syncPreferences } from "./syncPreferences";

vi.mock("./mocks/api", { spy: true });

afterEach(() => vi.clearAllMocks());

describe("syncPreferences, large text", () => {
  it("RF-CF-28: large text turned on is saved with the rest", async () => {
    const look = fakeLook();
    const stop = await syncPreferences(look);
    look.isLargeText.value = true;
    expect(api.savePreferences).toHaveBeenLastCalledWith(expect.objectContaining({ isLargeText: true }));
    stop();
  });

  it("RF-CF-28: a server that says nothing of the text leaves this device's", async () => {
    vi.mocked(api.getPreferences).mockResolvedValueOnce({
      isMotionOn: true,
      palette: "clay",
      colorMode: null,
    });
    const look = fakeLook();
    look.isLargeText.value = true;
    const stop = await syncPreferences(look);
    expect(look.apply).toHaveBeenCalledWith(expect.objectContaining({ isLargeText: true }));
    stop();
  });
});
