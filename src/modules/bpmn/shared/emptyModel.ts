// A new diagram (ADR-0051 §4, «POST /create»): one start event, without a name, and nothing else.
import type { BpmnModel } from "./types";

export const emptyModel = (): BpmnModel => ({
  nodes: [
    {
      id: "StartEvent_1",
      kind: "start",
      name: "",
      bounds: { x: 100, y: 100, width: 36, height: 36 },
      label: null,
    },
  ],
  flows: [],
  participants: [],
  annotations: [],
  associations: [],
});
