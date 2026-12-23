// RF-PN-05, CU-22: an element is marked chosen, under the mouse, or as the one a new line would reach.
import { describe, expect, it } from "vitest";
import { shapeClass } from "./shapeLook";

describe("shapeClass (CU-22)", () => {
  it.each([
    { look: null, name: "bpmnShape" },
    { look: "chosen", name: "bpmnShape bpmnIsChosen" },
    { look: "hovered", name: "bpmnShape bpmnIsHovered" },
    { look: "target", name: "bpmnShape bpmnIsTarget" },
  ] as const)("$look", ({ look, name }) => {
    expect(shapeClass("bpmnShape", look)).toBe(name);
  });
});
