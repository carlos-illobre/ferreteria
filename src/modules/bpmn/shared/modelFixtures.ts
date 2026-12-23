// Invented models for the module's tests (ADR-0051 §9): nodes and flows placed like the editor would, and a long
// process (a start, tasks in a row in two lanes, an end and a note) of any number of elements.
import type { BpmnFlow, BpmnModel, BpmnNode, NodeKind } from "./types";

const sizes: Record<NodeKind, { width: number; height: number }> = {
  start: { width: 36, height: 36 },
  end: { width: 36, height: 36 },
  task: { width: 100, height: 80 },
  exclusive: { width: 50, height: 50 },
  parallel: { width: 50, height: 50 },
};

// A node whose centre is (x, y).
export const testNode = (id: string, kind: NodeKind, centre: { x: number; y: number }): BpmnNode => {
  const { width, height } = sizes[kind];
  return {
    id,
    kind,
    name: "",
    bounds: { x: centre.x - width / 2, y: centre.y - height / 2, width, height },
    label: null,
  };
};

export const testFlow = (id: string, source: BpmnNode, target: BpmnNode): BpmnFlow => ({
  id,
  source: source.id,
  target: target.id,
  name: "",
  waypoints: [
    { x: source.bounds.x + source.bounds.width, y: source.bounds.y + source.bounds.height / 2 },
    { x: target.bounds.x, y: target.bounds.y + target.bounds.height / 2 },
  ],
  label: null,
});

export const testModel = (nodes: BpmnNode[], flows: BpmnFlow[] = []): BpmnModel => ({
  nodes,
  flows,
  participants: [],
  annotations: [],
  associations: [],
});

// A participant of the given width with two lanes, and a note on the start event, below it.
const poolAndNote = (width: number): Pick<BpmnModel, "participants" | "annotations" | "associations"> => ({
  participants: [
    {
      id: "Pool",
      name: "Local",
      bounds: { x: 0, y: 0, width, height: 400 },
      lanes: [
        { id: "Lane_a", name: "Mostrador", height: 200 },
        { id: "Lane_b", name: "Depósito", height: 200 },
      ],
    },
  ],
  annotations: [{ id: "Note", text: "Una nota", bounds: { x: 100, y: 420, width: 100, height: 40 } }],
  associations: [
    {
      id: "Note_link",
      annotation: "Note",
      element: "Start",
      waypoints: [
        { x: 100, y: 118 },
        { x: 150, y: 420 },
      ],
    },
  ],
});

// tasks named «Paso n», alternating between two lanes: 2 × tasks + 9 elements.
export const longProcess = (tasks: number): BpmnModel => {
  const nodes = [
    testNode("Start", "start", { x: 100, y: 100 }),
    ...Array.from({ length: tasks }, (_, n) => ({
      ...testNode(`Task_${n}`, "task", { x: 250 + n * 150, y: n % 2 ? 300 : 100 }),
      name: `Paso ${n}: revisar el pedido del cliente y anotarlo`,
    })),
  ];
  const end = testNode("End", "end", { x: 250 + tasks * 150, y: 100 });
  const all = [...nodes, end];
  const flows: BpmnFlow[] = [];
  all.reduce((source, target) => {
    flows.push(testFlow(`Flow_${flows.length}`, source, target));
    return target;
  });
  return { ...testModel(all, flows), ...poolAndNote(300 + tasks * 150) };
};
