// The elements of a file the editor does not draw, in Spanish words with how many (RF-PN-11, CU-22): the module names
// each by a key («timerEvent», «subProcess», «verticalParticipant»); the server's refusal and the screen say
// «evento de tiempo (2), subproceso (1)». A key without words here (a BPMN element nobody draws) is «otro elemento».
import type { UnsupportedElement } from "@modules/bpmn/shared/types";

const words: Readonly<Record<string, string>> = {
  timerEvent: "evento de tiempo",
  messageEvent: "evento de mensaje",
  signalEvent: "evento de señal",
  errorEvent: "evento de error",
  escalationEvent: "evento de escalamiento",
  compensateEvent: "evento de compensación",
  conditionalEvent: "evento con condición",
  linkEvent: "evento de enlace",
  terminateEvent: "evento de terminar todo",
  cancelEvent: "evento de cancelar",
  intermediateCatchEvent: "evento intermedio",
  intermediateThrowEvent: "evento intermedio",
  boundaryEvent: "evento en el borde de una tarea",
  subProcess: "subproceso",
  adHocSubProcess: "subproceso libre",
  transaction: "transacción",
  callActivity: "llamada a otro proceso",
  inclusiveGateway: "compuerta inclusiva",
  complexGateway: "compuerta compleja",
  eventBasedGateway: "compuerta por eventos",
  dataObject: "dato",
  dataObjectReference: "dato",
  dataStoreReference: "almacén de datos",
  dataInputAssociation: "conexión de datos",
  dataOutputAssociation: "conexión de datos",
  messageFlow: "mensaje entre participantes",
  group: "grupo",
  standardLoopCharacteristics: "repetición",
  multiInstanceLoopCharacteristics: "varias instancias",
  verticalParticipant: "participante vertical",
};

const other = "otro elemento";
// S6 SRV-9: a Map, so a key from the file such as «constructor» finds no word of JavaScript's own.
const wordOf = new Map(Object.entries(words));

// The same words add up: two kinds of intermediate events are «evento intermedio (3)».
export const unsupportedElementsText = (elements: readonly UnsupportedElement[]): string => {
  const counts = new Map<string, number>();
  for (const { element, count } of elements) {
    const word = wordOf.get(element) ?? other;
    counts.set(word, (counts.get(word) ?? 0) + count);
  }
  return [...counts].map(([word, count]) => `${word} (${count})`).join(", ");
};
