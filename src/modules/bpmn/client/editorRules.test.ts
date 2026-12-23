// ADR-0051 §3: every change of the editor's rules gives a model checkModel accepts. A fixed series of a thousand
// changes, chosen from a seeded sequence, on a process in a participant with lanes.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { checkModel } from "../shared/checkModel";
import { modelIds } from "../shared/modelIds";
import type { BpmnModel, NodeKind } from "../shared/types";
import { addNode } from "./addNode";
import { appendNext } from "./appendNext";
import { changeKind } from "./changeKind";
import { clipboard } from "./clipboard";
import { connect } from "./connect";
import { pooledProcess } from "./editorFixtures";
import { laneOps } from "./laneOps";
import { moveElements } from "./moveElements";
import { removeElements } from "./removeElements";
import { rename } from "./rename";

// A linear congruential sequence: the same numbers on every run.
const sequence = (seed: number) => {
  let state = seed;
  return (below: number): number => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state % below;
  };
};

const kinds: NodeKind[] = ["start", "end", "task", "exclusive", "parallel"];

type Step = (model: BpmnModel, pick: (below: number) => number) => BpmnModel | null | undefined;

const anyId = (model: BpmnModel, pick: (below: number) => number): string => {
  const ids = modelIds(model);
  return ids[pick(ids.length)] ?? "";
};

const steps: Step[] = [
  (model, pick) => addNode(model, kinds[pick(5)] ?? "task", { x: pick(900) - 100, y: pick(700) - 100 }).model,
  (model, pick) => appendNext(model, anyId(model, pick), kinds[pick(5)] ?? "task")?.model,
  (model, pick) => connect(model, anyId(model, pick), anyId(model, pick))?.model,
  (model, pick) => moveElements(model, [anyId(model, pick)], { x: pick(200) - 100, y: pick(200) - 100 }),
  (model, pick) => (pick(4) ? model : removeElements(model, [anyId(model, pick)])),
  (model, pick) => rename(model, anyId(model, pick), "Paso del proceso"),
  (model, pick) => changeKind(model, anyId(model, pick), kinds[pick(5)] ?? "task"),
  (model, pick) =>
    clipboard.paste(model, clipboard.copy(model, [anyId(model, pick), anyId(model, pick)])).model,
  (model, pick) => (pick(3) ? model : laneOps.add(model).model),
  (model, pick) => laneOps.resize(model, anyId(model, pick), pick(300)),
];

describe("the editor's rules together (ADR-0051 §3)", () => {
  it("keep every model valid through a thousand changes", () => {
    const pick = sequence(7);
    let model = pooledProcess();
    for (let n = 0; n < 1000; n += 1) {
      const step = steps[pick(steps.length)] as Step;
      model = step(model, pick) ?? model;
      expect(checkModel(model, defaultBpmnLimits), `change ${n}`).toBeNull();
    }
    expect(model.nodes.length).toBeGreaterThan(20);
  });
});
