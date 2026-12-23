// ADR-0007: Lavanda is the base palette and the other three override only colors; the names are the ones
// Configuración shows.
import { describe, expect, it } from "vitest";
import { palettes } from "./palettes";

describe("palettes", () => {
  it("ADR-0007: Lavanda first, then Arcilla, Acero and Bosque", () => {
    expect(palettes).toEqual([
      { id: "lavender", name: "Lavanda" },
      { id: "clay", name: "Arcilla" },
      { id: "steel", name: "Acero" },
      { id: "forest", name: "Bosque" },
    ]);
  });
});
