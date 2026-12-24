// CU-06 ADR-0011: the screen of an address, also under the folder a build is served from.
import { afterEach, describe, expect, it, vi } from "vitest";
import { findFrameScreen } from "./findFrameScreen";
import { testScreens } from "./frameFixtures";

const idAt = (path: string): string | undefined => findFrameScreen(testScreens, path)?.id;

afterEach(() => vi.unstubAllEnvs());

describe("findFrameScreen", () => {
  it("CU-06: a path with an id is the screen that takes it, whatever the id", () => {
    expect(idAt("/")).toBe("home");
    expect(idAt("/book/b-12")).toBe("book");
    expect(idAt("/book/b-12/")).toBe("book");
  });

  it("CU-06: an address that is no screen's is none", () => {
    expect(idAt("/book")).toBeUndefined();
    expect(idAt("/book/b-12/pages")).toBeUndefined();
    expect(idAt("/no-such-screen")).toBeUndefined();
  });

  it("ADR-0011: under a folder, its screens only, with or without the last slash", () => {
    vi.stubEnv("BASE_URL", "/library/");
    expect([idAt("/library"), idAt("/library/"), idAt("/library/books")]).toEqual(["home", "home", "books"]);
    expect(idAt("/books")).toBeUndefined();
  });
});
