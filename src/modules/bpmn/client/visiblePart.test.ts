// RNF-20, ADR-0051 §10: only what is on the screen, with a margin, is drawn; with everything seen, the same model.
import { describe, expect, it } from "vitest";
import { pooledProcess } from "./editorFixtures";
import { visiblePart } from "./visiblePart";

const model = pooledProcess();
const ids = (part: ReturnType<typeof visiblePart>): string[] =>
  [...part.nodes, ...part.annotations, ...part.flows, ...part.associations].map(({ id }) => id);

describe("visiblePart (RNF-20)", () => {
  it("is the same model when all of it is seen", () => {
    expect(visiblePart(model, { x: 0, y: 0, scale: 1 }, { width: 800, height: 600 })).toBe(model);
  });

  it("keeps what is on the screen or within the margin, and the participant", () => {
    // Zoomed ×4 on the top left: with the margin, the drawing from (−50, −50) to (125, 125).
    const part = visiblePart(model, { x: 0, y: 0, scale: 4 }, { width: 300, height: 300 });
    expect(ids(part)).toEqual(["Start", "Flow_a"]);
    expect(part.participants).toBe(model.participants);
  });

  it("keeps a node whose name only is seen, and a flow whose name only is seen", () => {
    const far = { x: 1000, y: 1000, width: 10, height: 10 };
    const placed = {
      ...model,
      nodes: model.nodes.map((node) => ({
        ...node,
        bounds: { ...far },
        label: node.id === "End" ? { x: 0, y: 0, width: 5, height: 5 } : null,
      })),
      flows: model.flows.map((flow) => ({
        ...flow,
        waypoints: [
          { x: 900, y: 900 },
          { x: 950, y: 900 },
        ],
        label: flow.id === "Flow_b" ? { x: 0, y: 0, width: 5, height: 5 } : null,
      })),
      annotations: [],
      associations: [],
    };
    expect(ids(visiblePart(placed, { x: 0, y: 0, scale: 1 }, { width: 100, height: 100 }))).toEqual([
      "End",
      "Flow_b",
    ]);
  });
});
