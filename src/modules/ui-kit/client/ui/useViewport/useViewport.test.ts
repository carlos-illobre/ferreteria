// ADR-0009: up to 899 px is the phone, from 900 px the computer; turning the device or resizing the window changes it.
import { describe, expect, it, vi } from "vitest";

const screen = vi.hoisted(() => {
  const query = { matches: true, media: "", onChange: (): void => undefined };
  vi.stubGlobal("window", {
    matchMedia: (media: string) => {
      query.media = media;
      return {
        get matches() {
          return query.matches;
        },
        addEventListener: (_name: string, onChange: () => void) => (query.onChange = onChange),
      };
    },
  });
  return query;
});

const { useViewport } = await import("./useViewport");

describe("useViewport", () => {
  it("ADR-0009: the phone up to 899 px, the same width CSS uses", () => {
    expect(screen.media).toBe("(max-width: 899px)");
    expect(useViewport().isPhone.value).toBe(true);
  });

  it("ADR-0009: a window made wider than 899 px is the computer, and back", () => {
    screen.matches = false;
    screen.onChange();
    expect(useViewport().isPhone.value).toBe(false);
    screen.matches = true;
    screen.onChange();
    expect(useViewport().isPhone.value).toBe(true);
  });
});
