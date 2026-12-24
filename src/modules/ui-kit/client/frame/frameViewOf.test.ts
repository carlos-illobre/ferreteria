// CU-06: the title, the tab and the way back of the screen that is open.
import { afterEach, describe, expect, it } from "vitest";
import { screenTitle } from "../ui/useScreenTitle/screenTitle";
import { testSetup } from "./frameFixtures";
import { frameViewOf } from "./frameViewOf";

const setup = testSetup(new Set());

afterEach(() => (screenTitle.value = null));

describe("frameViewOf", () => {
  it("ADR-0009: a screen of the menu: its title, itself as the tab, no way back", () => {
    expect(frameViewOf(setup, "/loans")).toEqual({
      screenId: "loans",
      tabId: "loans",
      title: "Préstamos",
      back: undefined,
    });
  });

  it("CU-06: a screen opened from a list: the list's tab and the way back to it, with the title it gives itself", () => {
    screenTitle.value = "Martín Fierro";
    expect(frameViewOf(setup, "/book/b-12")).toEqual({
      screenId: "book",
      tabId: "books",
      title: "Martín Fierro",
      back: { label: "Libros", screenId: "books" },
    });
  });

  it("ADR-0055 §2: an address that is no screen's has the app's name", () => {
    expect(frameViewOf(setup, "/no-such-screen")).toEqual({
      screenId: "",
      tabId: "",
      title: "Biblioteca",
      back: undefined,
    });
  });
});
