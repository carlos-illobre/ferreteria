// RF-PN-18: each element is said with its kind, its name, its lane and what follows it, in the host's words; each
// change made with the keys is said too.
import { describe, expect, it } from "vitest";
import type { BpmnModel } from "../shared/types";
import { announceChange } from "./announceChange";
import { pooledProcess } from "./editorFixtures";
import { elementLabels } from "./elementLabels";
import { fillText } from "./fillText";
import { testTexts } from "./keysFixtures";

const named = (model: BpmnModel, names: Record<string, string>): BpmnModel => ({
  ...model,
  nodes: model.nodes.map((node) => ({ ...node, name: names[node.id] ?? node.name })),
  flows: model.flows.map((flow) => ({ ...flow, name: names[flow.id] ?? flow.name })),
});

const model = named(pooledProcess(), {
  Task: "Cobrar",
  End: "Vendido",
  Store: "Preparar\n  el  pedido",
  Flow_b: "Sí",
});
const label = elementLabels(model, testTexts);

describe("elementLabels (RF-PN-18)", () => {
  it("says a node's kind, name, lane and what follows it", () => {
    expect(label("End")).toBe("Evento de fin «Vendido», en Mostrador");
    expect(label("Task")).toBe(
      "Tarea «Cobrar», en Mostrador; sigue: Evento de fin «Vendido», Tarea «Preparar el pedido»",
    );
  });

  it("says the card's example", () => {
    const one = { ...model, flows: model.flows.filter(({ id }) => id !== "Flow_c") };
    expect(elementLabels(one, testTexts)("Task")).toBe(
      "Tarea «Cobrar», en Mostrador; sigue: Evento de fin «Vendido»",
    );
  });

  it("says only the kind of what has no name, and no lane outside a participant or in a lane with none", () => {
    const loose = { ...model, participants: [] };
    expect(elementLabels(loose, testTexts)("Start")).toBe("Evento de inicio; sigue: Tarea «Cobrar»");
    const pool = model.participants[0] as BpmnModel["participants"][0];
    const blank = {
      ...model,
      participants: [{ ...pool, lanes: pool.lanes.map((lane) => ({ ...lane, name: " " })) }],
    };
    expect(elementLabels(blank, testTexts)("End")).toBe("Evento de fin «Vendido»");
  });

  it("says a flow with its name and the node it reaches", () => {
    expect(label("Flow_b")).toBe("Flecha «Sí»; sigue: Evento de fin «Vendido»");
    expect(label("Flow_a")).toBe("Flecha; sigue: Tarea «Cobrar»");
  });

  it("says a note, its link, the participant and a lane", () => {
    expect(label("Note")).toBe("Nota «Revisar»");
    expect(label("Link")).toBe("Unión de la nota");
    expect(label("Pool")).toBe("Participante «Local»");
    expect(label("Lane_b")).toBe("Carril «Depósito»");
  });

  it("says nothing of an id that is not in the drawing", () => {
    expect(label("Gone")).toBe("");
  });
});

describe("announceChange (RF-PN-18)", () => {
  it("says the change with the element it touched", () => {
    expect(announceChange(testTexts, { change: "added", model, id: "End" })).toBe(
      "Se agregó: Evento de fin «Vendido», en Mostrador",
    );
  });

  it("says a change that touches no element in the host's words alone", () => {
    expect(announceChange(testTexts, { change: "undone", model, id: null })).toBe(
      "Se deshizo el último cambio",
    );
  });
});

describe("fillText (RF-PN-20)", () => {
  it("puts each value once, so a name with its own braces is said as written", () => {
    expect(fillText("{kind} «{name}»", { kind: "Tarea", name: "{kind}" })).toBe("Tarea «{kind}»");
    expect(fillText("{a} {b}", { a: "1" })).toBe("1 {b}");
  });
});
