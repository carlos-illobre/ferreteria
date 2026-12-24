// CU-22 RF-PN-01 RF-PN-05 RF-PN-06 RF-PN-08: opening a diagram, editing it and leaving the editor, and what the screen
// does when someone else saves or deletes the open one.
import type { BpmnModel } from "@modules/bpmn/shared/types";
import { getProcessesData } from "./api";
import type { Processes } from "./createProcesses";
import { diagramOf } from "./diagramOf";
import type { DiagramChange } from "./processesTypes";

export interface ProcessActions {
  open: (id: string) => Promise<void>;
  closePage: () => void;
  startEdit: () => void;
  changed: (model: BpmnModel) => void;
  finishEdit: () => void;
  leave: () => void;
  hear: (change: DiagramChange) => Promise<void>;
  // RF-PN-08: after someone else deleted the open one: the computer opens the first of the list, the phone goes back.
  dropGone: () => Promise<void>;
}

// The drawing of the open diagram, again from the server; null once it is gone.
const reload = async (store: Processes, id: string): Promise<void> => {
  const diagram = await diagramOf(id);
  if (store.openId.value === id) store.opened.value = diagram;
};

const stopEditing = (store: Processes): void => {
  store.layer.value = null;
  store.isEditing.value = false;
  store.edited.value = null;
  store.placing.value = null;
  store.canUndo.value = false;
  store.canRedo.value = false;
};

// RF-PN-08: the list follows at once; the one open says who did it, and whoever only looks sees the new drawing.
const hear = async (store: Processes, change: DiagramChange): Promise<void> => {
  store.diagrams.value = (await getProcessesData()).diagrams;
  if (change.id !== store.openId.value) return;
  store.heard.value = change;
  if (change.kind === "saved" && !store.isEditing.value) await reload(store, change.id);
};

// RF-PN-08: what was deleted by someone else leaves the screen; on the computer the first one opens.
const dropGone = async (store: Processes): Promise<void> => {
  stopEditing(store);
  store.heard.value = null;
  store.isPageOpen.value = false;
  const first = store.isPhone ? undefined : store.diagrams.value[0]?.id;
  store.openId.value = first ?? null;
  store.opened.value = null;
  if (first) await reload(store, first);
};

export const processActions = (store: Processes): ProcessActions => ({
  open: async (id) => {
    stopEditing(store);
    store.openId.value = id;
    store.opened.value = null;
    store.heard.value = null;
    store.isPageOpen.value = true;
    await reload(store, id);
  },
  closePage: () => {
    store.isPageOpen.value = false;
  },
  startEdit: () => {
    store.isEditing.value = true;
  },
  changed: (model) => {
    store.edited.value = model;
    store.placing.value = null;
    store.canUndo.value = store.canvas.current?.canUndo() ?? false;
    store.canRedo.value = store.canvas.current?.canRedo() ?? false;
  },
  // RF-PN-06: with unsaved changes it asks first.
  finishEdit: () => {
    if (store.isDirty.value) store.layer.value = "leave";
    else stopEditing(store);
  },
  leave: () => {
    stopEditing(store);
    const id = store.openId.value;
    if (id && store.heard.value?.kind !== "deleted") void reload(store, id);
  },
  hear: (change) => hear(store, change),
  dropGone: () => dropGone(store),
});
