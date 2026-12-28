// CU-22 RF-PN-01 RF-PN-05 RF-PN-06 RF-PN-08: opening a diagram, editing it and leaving the editor, and what the screen
// does when someone else saves or deletes the open one.
import { canDo } from "@domain/Access/canDo";
import type { BpmnModel } from "@modules/bpmn/shared/types";
import type { DiagramRow } from "@shared/processes/types";
import type { Processes } from "./createProcesses";
import { diagramOf } from "./diagramOf";
import { listOf, ownWritesDone } from "./ownWrites";
import type { DiagramChange, HeardChange, OpenDiagram } from "./processesTypes";

export interface ProcessActions {
  open: (id: string) => Promise<void>;
  closePage: () => void;
  startEdit: () => void;
  changed: (model: BpmnModel) => void;
  finishEdit: () => void;
  leave: () => void;
  // null: what was sent while the event channel was cut did not arrive.
  hear: (heard: HeardChange | null) => Promise<void>;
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

// RF-PN-08: the list follows at once. If the open one was saved past the version on screen, or is gone, it says who
// did it (a deletion does not say who), and whoever only looks sees the new drawing. What this screen wrote itself
// is not said: its own answer is waited for first.
// What happened to the open one, if past what is on screen.
const changeOf = (list: DiagramRow[], opened: OpenDiagram, by: string): DiagramChange | null => {
  const { id, version } = opened;
  const row = list.find((one) => one.id === id);
  if (!row) return { id, kind: "deleted", by };
  return row.version > version ? { id, kind: "saved", by: row.updatedBy } : null;
};

// Only for the one open, once its drawing is there.
const openChange = (store: Processes, list: DiagramRow[], { id, by }: HeardChange): DiagramChange | null => {
  const opened = store.opened.value;
  return opened && opened.id === id && store.openId.value === id ? changeOf(list, opened, by) : null;
};

// Missed, it may be the open one's; who deleted it is not known.
const orOpened = (store: Processes, heard: HeardChange | null): HeardChange =>
  heard ?? { id: store.openId.value ?? "", by: "Otra persona" };

const hear = async (store: Processes, said: HeardChange | null): Promise<void> => {
  const heard = orOpened(store, said);
  await ownWritesDone(store);
  const list = await listOf(store);
  store.diagrams.value = list;
  const change = openChange(store, list, heard);
  if (!change) return;
  store.heard.value = change;
  if (change.kind === "saved" && !store.isEditing.value) await reload(store, heard.id);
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
    store.isEditing.value = canDo("processes.edit") && store.opened.value?.isUnreadable !== true;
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
  hear: (heard) => hear(store, heard),
  dropGone: () => dropGone(store),
});
