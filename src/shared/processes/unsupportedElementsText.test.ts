// The words of the elements the editor does not draw (RF-PN-11, CU-22 «Traer un archivo con elementos que no dibuja»).
import { describe, expect, it } from "vitest";
import { unsupportedElementsText } from "./unsupportedElementsText";

describe("unsupportedElementsText", () => {
  it("RF-PN-11: each key in Spanish words, with how many", () => {
    expect(
      unsupportedElementsText([
        { element: "timerEvent", count: 2 },
        { element: "subProcess", count: 1 },
      ]),
    ).toBe("evento de tiempo (2), subproceso (1)");
  });

  it("RF-PN-11: the same words add up, and a key without words is «otro elemento»", () => {
    expect(
      unsupportedElementsText([
        { element: "intermediateCatchEvent", count: 1 },
        { element: "intermediateThrowEvent", count: 2 },
        { element: "choreographyTask", count: 1 },
        { element: "conversation", count: 1 },
      ]),
    ).toBe("evento intermedio (3), otro elemento (2)");
  });

  it("S6 SRV-9 UI-7 RF-PN-11: names of JavaScript's own (constructor, toString, __proto__) are «otro elemento», never code", () => {
    expect(
      unsupportedElementsText([
        { element: "constructor", count: 1 },
        { element: "toString", count: 1 },
        { element: "__proto__", count: 1 },
      ]),
    ).toBe("otro elemento (3)");
  });
});
