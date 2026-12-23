// CU-22 («Una conexión que la norma no permite»): every pair of kinds, for a sequence flow and for an association,
// by connectionRules and by checkModel on a model with that connection.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { checkModel } from "./checkModel";
import { type ConnectionEnd, connectionRules } from "./connectionRules";
import { testFlow, testModel, testNode } from "./modelFixtures";
import type { BpmnModel, NodeKind } from "./types";

const nodeKinds: NodeKind[] = ["start", "end", "task", "exclusive", "parallel"];
const ends: ConnectionEnd[] = [...nodeKinds, "annotation", "flow"];

// Rows: from; columns: start, end, task, exclusive, parallel, annotation, flow.
const sequence: Record<ConnectionEnd, string> = {
  start: "-++++--",
  end: "-------",
  task: "-++++--",
  exclusive: "-++++--",
  parallel: "-++++--",
  annotation: "-------",
  flow: "-------",
};
const association: Record<ConnectionEnd, string> = {
  start: "-----+-",
  end: "-----+-",
  task: "-----+-",
  exclusive: "-----+-",
  parallel: "-----+-",
  annotation: "+++++-+",
  flow: "-----+-",
};

const cases = (table: Record<ConnectionEnd, string>) =>
  ends.flatMap((from) => ends.map((to, column) => ({ from, to, isAllowed: table[from][column] === "+" })));

// A model with a sequence flow between two nodes of those kinds.
const withFlow = (from: NodeKind, to: NodeKind): BpmnModel => {
  const source = testNode("A", from, { x: 100, y: 100 });
  const target = testNode("B", to, { x: 300, y: 100 });
  return testModel([source, target], [testFlow("F", source, target)]);
};

describe("connectionRules", () => {
  it.each(cases(sequence))(
    "CU-22: a sequence flow from $from to $to: $isAllowed",
    ({ from, to, isAllowed }) => {
      expect(connectionRules("sequence", from, to)).toBe(isAllowed);
    },
  );

  it.each(cases(association))(
    "CU-22: an association from $from to $to: $isAllowed",
    ({ from, to, isAllowed }) => {
      expect(connectionRules("association", from, to)).toBe(isAllowed);
    },
  );
});

describe("checkModel with each pair of node kinds", () => {
  const pairs = nodeKinds.flatMap((from) => nodeKinds.map((to) => ({ from, to })));

  it.each(pairs)("CU-22: a flow from $from to $to is checked like the rules say", ({ from, to }) => {
    const refusal = checkModel(withFlow(from, to), defaultBpmnLimits);
    expect(refusal?.code ?? "fine").toBe(connectionRules("sequence", from, to) ? "fine" : "broken_diagram");
  });

  it("CU-22: an element never connects to itself", () => {
    const task = testNode("A", "task", { x: 100, y: 100 });
    expect(checkModel(testModel([task], [testFlow("F", task, task)]), defaultBpmnLimits)?.code).toBe(
      "broken_diagram",
    );
  });
});
