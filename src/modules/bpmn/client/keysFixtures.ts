// Invented words for the keys' tests (RF-PN-18, ADR-0051 §9): what a host in Spanish would give the canvas.
import type { BpmnCanvasTexts } from "./canvasTexts";

export const testTexts: BpmnCanvasTexts = {
  canvas: "Diagrama",
  appendTask: "Agregar tarea",
  appendExclusive: "Agregar compuerta",
  appendEnd: "Agregar fin",
  connect: "Conectar",
  changeKind: "Cambiar el tipo",
  rename: "Escribir el nombre",
  remove: "Borrar",
  resizeLane: "Cambiar el alto del carril",
  nameBox: "Nombre",
  kinds: {
    start: "Evento de inicio",
    end: "Evento de fin",
    task: "Tarea",
    exclusive: "Compuerta exclusiva",
    parallel: "Compuerta paralela",
    flow: "Flecha",
    association: "Unión de la nota",
    annotation: "Nota",
    participant: "Participante",
    lane: "Carril",
  },
  named: "{kind} «{name}»",
  inLane: "{element}, en {lane}",
  next: "{element}; sigue: {next}",
  changes: {
    added: "Se agregó: {element}",
    moved: "{element}",
    removed: "Se borró: {element}",
    undone: "Se deshizo el último cambio",
    redone: "Se rehízo el cambio",
    copied: "Copiado",
    pasted: "Se pegó: {element}",
  },
};
