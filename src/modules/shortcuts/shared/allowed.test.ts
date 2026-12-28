// RF-TE-20, RF-TE-26: which keys a shortcut may have, and why not the others.
import { describe, expect, it } from "vitest";
import { whyNotAllowed } from "./allowed";

describe("whyNotAllowed", () => {
  it.each([..."ABCGHIJKLMNÑOPQRSTUVWXYZ0123456789."])("RF-TE-20: Alt + %s is allowed", (key) => {
    expect(whyNotAllowed(`Alt+${key}`)).toBeNull();
  });

  it("written in another way it is the same key", () => {
    expect(whyNotAllowed("alt+k")).toBeNull();
    expect(whyNotAllowed("shift+ctrl+t")).toBe("browser");
  });

  it.each([
    ...["Alt+D", "Alt+E", "Alt+F", "Alt+F4", "Alt+Home", "Alt+ArrowLeft", "Alt+ArrowRight"],
    ...["Ctrl+W", "Ctrl+T", "Ctrl+Tab", "Ctrl+Shift+T", "Ctrl+PageUp", "Ctrl+C", "Ctrl+K", "Meta+Shift+W"],
    ...["F5", "F11", "F12"],
  ])("RF-TE-20: %s is the browser's", (combo) => {
    expect(whyNotAllowed(combo)).toBe("browser");
  });

  it.each([
    ...["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Shift+ArrowDown"],
    ...["Enter", "Escape", "Tab", "Shift+Tab"],
  ])("RF-TE-26: %s is for moving around", (combo) => {
    expect(whyNotAllowed(combo)).toBe("navigation");
  });

  it.each([
    ...["K", "/", "F2", "Shift+A", "Alt+Shift+O", "Alt+/", "Alt+Enter", "Alt+Numpad6", "Alt+Alt", ""],
    // AltGr + Q writes @.
    "Ctrl+Alt+Q",
  ])("RF-TE-20: «%s» is not Alt and a letter", (combo) => {
    expect(whyNotAllowed(combo)).toBe("shape");
  });
});
