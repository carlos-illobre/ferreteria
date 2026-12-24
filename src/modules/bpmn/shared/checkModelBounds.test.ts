// checkModel and S6 (SRV-1, SRV-4; RF-PN-13, RF-PN-19): the lanes of a participant and how far and big a drawing may
// be, so writing stays fast and what is saved can be read again.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { checkModel } from "./checkModel";
import { longProcess } from "./modelFixtures";
import type { BpmnModel } from "./types";

const codeOf = (model: BpmnModel): string => checkModel(model, defaultBpmnLimits)?.code ?? "fine";
const long = longProcess(4);
const pool = long.participants[0] ?? {
  id: "",
  name: "",
  bounds: { x: 0, y: 0, width: 0, height: 0 },
  lanes: [],
};

describe("checkModel bounds", () => {
  it("S6 SRV-4 RF-PN-19: coordinates and sizes up to a million; past it, or a lane wider than its participant, broken", () => {
    const [first] = long.annotations;
    if (!first) throw new Error("no note");
    const at = (x: number): BpmnModel => ({
      ...long,
      annotations: [{ ...first, bounds: { ...first.bounds, x } }, ...long.annotations.slice(1)],
    });
    expect(codeOf(at(1_000_000))).toBe("fine");
    expect(codeOf(at(-1_000_000))).toBe("fine");
    expect(codeOf(at(1e300))).toBe("broken_diagram");
    const tall = { ...pool, lanes: pool.lanes.map((lane) => ({ ...lane, height: 1e308 })) };
    expect(codeOf({ ...long, participants: [tall] })).toBe("broken_diagram");
    const narrow = { ...pool, bounds: { ...pool.bounds, width: 5 } };
    expect(codeOf({ ...long, participants: [narrow] })).toBe("broken_diagram");
  });
  it("S6 SRV-1 RF-PN-13: up to 50 lanes; one more is refused, with the limit", () => {
    const lanes = (count: number): BpmnModel => ({
      ...long,
      participants: [
        {
          ...pool,
          lanes: Array.from({ length: count }, (_, n) => ({
            id: `L${n}`,
            name: "",
            height: pool.bounds.height / count,
          })),
        },
      ],
    });
    expect(codeOf(lanes(50))).toBe("fine");
    expect(checkModel(lanes(51), defaultBpmnLimits)).toMatchObject({ code: "too_many_lanes", limit: 50 });
  });
});
