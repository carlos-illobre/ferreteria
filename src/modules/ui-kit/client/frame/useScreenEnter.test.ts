// ADR-0009 ADR-0014: each screen plays its own entrance once.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { describe, expect, it } from "vitest";
import { useScreenEnter } from "./useScreenEnter";

// The class each screen of the list gets, one after the other, in the same frame.
const looksOf = (screenIds: string[], isFirstToo: boolean): string[] => {
  const looks: string[] = [];
  const parent = {} as Element;
  const Probe = ({ id }: { id: string }): null => {
    looks.push(useScreenEnter(id, "enters", isFirstToo));
    return null;
  };
  for (const id of screenIds) act(() => render(h(Probe, { id }), parent));
  return looks;
};

describe("useScreenEnter", () => {
  it("ADR-0009: on the computer every screen enters, also the first one", () => {
    expect(looksOf(["home", "books"], true)).toEqual(["enters", "enters"]);
  });

  it("ADR-0009: on the phone the app opens still: only the screens after the first one enter", () => {
    expect(looksOf(["home", "books", "home"], false)).toEqual(["", "enters", "enters"]);
  });

  it("ADR-0014: a screen drawn again keeps its class, so the entrance never replays nor starts late", () => {
    expect(looksOf(["home", "home", "books", "books"], false)).toEqual(["", "", "enters", "enters"]);
  });
});
