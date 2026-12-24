// CU-22 RF-PN-03 RF-PN-05: what «Agregar» offers, with the names of RF-PN-03 and what each is for, in the order a
// process is drawn; the lane last («Agregar carril»: the first one also makes the participant).
import type { PlacedKind } from "@modules/bpmn/client/canvasState";

export interface AddChoice {
  kind: PlacedKind | "lane";
  name: string;
  what: string;
}

export const addChoices: AddChoice[] = [
  { kind: "task", name: "Tarea", what: "Algo que hace alguien" },
  { kind: "exclusive", name: "Compuerta exclusiva", what: "Una decisión: se sigue por un camino" },
  { kind: "parallel", name: "Compuerta paralela", what: "Varios caminos a la vez, que se juntan" },
  { kind: "start", name: "Evento de inicio", what: "Dónde empieza el proceso" },
  { kind: "end", name: "Evento de fin", what: "Dónde termina" },
  { kind: "annotation", name: "Anotación de texto", what: "Una nota al lado de un paso" },
  { kind: "lane", name: "Agregar carril", what: "Quién hace cada cosa: Mostrador, Depósito" },
];
