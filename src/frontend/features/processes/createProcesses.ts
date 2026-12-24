// CU-22 RF-PN-01 RF-PN-05 RF-PN-06 RF-PN-08: the store of Procesos: the diagrams, the one open (beside the list on the
// computer, in its page on the phone) with its drawing, whether it is being edited and what is unsaved, the layer
// on top and what someone else did to it meanwhile.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { BpmnCanvasApi } from "@modules/bpmn/client/useCanvasApi";
import type { BpmnModel } from "@modules/bpmn/shared/types";
import type { DiagramRow, ProcessesData } from "@shared/processes/types";
import type { DiagramChange, OpenDiagram } from "./processesTypes";

// What is open over the screen: a form, the versions, a question or the phone's sheets.
export type ProcessesLayer =
  "new" | "rename" | "versions" | "leave" | "conflict" | "refused" | "add" | "file";

export interface Processes {
  // The phone opens a diagram in its page; the computer always has one open beside the list.
  isPhone: boolean;
  diagrams: Signal<DiagramRow[]>;
  openId: Signal<string | null>;
  isPageOpen: Signal<boolean>;
  opened: Signal<OpenDiagram | null>;
  isEditing: Signal<boolean>;
  // The drawing on screen, once it changed: what «Guardar» sends.
  edited: Signal<BpmnModel | null>;
  isDirty: ReadonlySignal<boolean>;
  // RF-PN-05: the element of «Agregar» waiting for a press on the drawing to be placed.
  placing: Signal<string | null>;
  canUndo: Signal<boolean>;
  canRedo: Signal<boolean>;
  // The canvas, to undo, zoom, place, load and download (ADR-0051 §1).
  canvas: { current: BpmnCanvasApi | null };
  layer: Signal<ProcessesLayer | null>;
  // RF-PN-11: why a file was not brought in.
  refusal: Signal<string | null>;
  // RF-PN-08: someone else saved or deleted the open diagram.
  heard: Signal<DiagramChange | null>;
  nameProblem: Signal<string | null>;
  isSaving: Signal<boolean>;
  // RF-PN-08: the writes of this screen on their way (ownWrites).
  writes: Set<Promise<unknown>>;
  // RF-PN-09: deleted here, while «Deshacer» is offered and before the request goes.
  removing: Set<string>;
}

export const createProcesses = ({ diagrams }: ProcessesData, isPhone: boolean): Processes => {
  const edited = signal<BpmnModel | null>(null);
  return {
    isPhone,
    diagrams: signal(diagrams),
    openId: signal(isPhone ? null : (diagrams[0]?.id ?? null)),
    isPageOpen: signal(false),
    opened: signal(null),
    isEditing: signal(false),
    edited,
    isDirty: computed(() => edited.value !== null),
    placing: signal(null),
    canUndo: signal(false),
    canRedo: signal(false),
    canvas: { current: null },
    layer: signal(null),
    refusal: signal(null),
    heard: signal(null),
    nameProblem: signal(null),
    isSaving: signal(false),
    writes: new Set(),
    removing: new Set(),
  };
};
