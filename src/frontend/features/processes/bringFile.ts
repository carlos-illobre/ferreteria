// CU-22 RF-PN-11: «Traer de un archivo» a .bpmn or .xml made in another program. The file is never trusted: one past
// the size allowed is refused before it is read, and the rest is read here with the BPMN module's reader (readBpmn,
// inside the canvas), which rejects DOCTYPE and entities and caps depth and elements. What it changed is said; a file
// that cannot be drawn is refused with why, without touching what is on screen. What comes in can be undone, and is
// saved with «Guardar», where the server reads it again with its own limits.
import { canDo } from "@domain/Access/canDo";
import { bpmnRefusal } from "@modules/bpmn/shared/bpmnRefusal";
import type { BpmnCanvasApi } from "@modules/bpmn/client/useCanvasApi";
import type { BpmnRefusal } from "@modules/bpmn/shared/types";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { canvasLimits } from "./canvasLimits";
import type { Processes } from "./createProcesses";
import { fileNoticeText } from "./fileNoticeText";
import { fileRefusalText } from "./fileRefusalText";

const refuse = (store: Processes, refusal: BpmnRefusal): void => {
  store.refusal.value = fileRefusalText(refusal);
  store.layer.value = "refused";
};

// Only into the editor, with «Cambiar procesos».
const canvasOf = (store: Processes): BpmnCanvasApi | null =>
  store.isEditing.value && canDo("processes.edit") ? store.canvas.current : null;

export const bringFile = async (store: Processes, file: Blob): Promise<void> => {
  const canvas = canvasOf(store);
  if (!canvas) return;
  const { maxBytes } = canvasLimits;
  if (file.size > maxBytes) return refuse(store, bpmnRefusal("diagram_too_large", { limit: maxBytes }));
  const read = canvas.load(await file.text());
  if ("code" in read) return refuse(store, read);
  // S6 UI-5: what is written can take more than the file brought; past the size, it could neither be saved nor
  // kept on reloading, so it is taken back now.
  if (new TextEncoder().encode(writeBpmn(read.model, "Ferrebress")).length > maxBytes) {
    canvas.undo();
    return refuse(store, bpmnRefusal("diagram_too_large", { limit: maxBytes }));
  }
  const notices = read.notices.map(fileNoticeText);
  showToast({
    text: ["Se trajo el diagrama del archivo.", ...notices].join(" "),
    icon: "file-up",
    isOk: !notices.length,
  });
};
