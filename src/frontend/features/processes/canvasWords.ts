// CU-22 RF-PN-16 RF-PN-18 RF-PN-20: the words Ferrebress gives the BPMN canvas: its buttons beside the chosen element,
// the lane's handle, the name box and how a screen reader hears each element and each change made with the keys
// («Tarea «Cobrar», en Mostrador; sigue: Evento de fin «Vendido»»). The kinds are the names of RF-PN-03.
import type { BpmnCanvasTexts } from "@modules/bpmn/client/canvasTexts";

export const canvasWords: BpmnCanvasTexts = {
  canvas: "Dibujo del diagrama",
  appendTask: "Agregar una tarea después",
  appendExclusive: "Agregar una compuerta después",
  appendEnd: "Agregar el fin después",
  connect: "Conectar con otro",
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
    association: "Unión de la anotación",
    annotation: "Anotación de texto",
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
