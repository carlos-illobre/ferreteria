// CU-22 RF-PN-01 RF-PN-07 RF-PN-09: a new diagram, its name and description, going back to an earlier version and
// deleting it with «Deshacer» (RNF-08).
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { HttpError } from "@lib/http/HttpError";
import type { DiagramRow, NewDiagram, VersionRow } from "@shared/processes/types";
import { createDiagram, deleteDiagram, getProcessesData, renameDiagram, restoreDiagram } from "./api";
import type { Processes } from "./createProcesses";
import { diagramOf } from "./diagramOf";
import { versionWhenText } from "./versionWhenText";

export interface DiagramActions {
  create: (draft: NewDiagram) => Promise<void>;
  rename: (draft: NewDiagram) => Promise<void>;
  restore: (version: VersionRow) => Promise<void>;
  remove: (row: DiagramRow) => void;
}

const takenText = "Ya hay un diagrama con ese nombre.";

const fresh = async (store: Processes, id: string): Promise<void> => {
  const [list, diagram] = await Promise.all([getProcessesData(), diagramOf(id)]);
  store.diagrams.value = list.diagrams;
  store.openId.value = id;
  store.opened.value = diagram;
};

// RF-PN-01: a name is not repeated; the form says so and stays open.
const named = async (store: Processes, ask: () => Promise<{ id: string }>): Promise<string | null> => {
  store.isSaving.value = true;
  store.nameProblem.value = null;
  try {
    const { id } = await ask();
    store.layer.value = null;
    return id;
  } catch (error) {
    if (!(error instanceof HttpError) || error.code !== "diagram_name_taken") throw error;
    store.nameProblem.value = takenText;
    return null;
  } finally {
    store.isSaving.value = false;
  }
};

// The deleted one was open: the phone goes back to the list; the computer opens the first one left.
const closeRemoved = (store: Processes): void => {
  store.isPageOpen.value = false;
  store.isEditing.value = false;
  store.edited.value = null;
  const next = store.isPhone ? null : (store.diagrams.value[0]?.id ?? null);
  store.openId.value = next;
  store.opened.value = null;
  // Only the drawing: the list from the server would still have the one deleted, not yet sent.
  if (next) void diagramOf(next).then((diagram) => (store.opened.value = diagram));
};

// RF-PN-09: gone at once; «Deshacer» puts it back where it was, and after it the request goes out.
const remove = (store: Processes, row: DiagramRow): void => {
  const before = store.diagrams.value;
  const wasOpen = store.openId.value === row.id;
  store.diagrams.value = before.filter(({ id }) => id !== row.id);
  if (wasOpen) closeRemoved(store);
  sendWithUndo({
    toast: { text: `Se borró el diagrama «${row.name}».`, icon: "trash-2" },
    send: () => deleteDiagram({ id: row.id, version: row.version }),
    undo: () => {
      store.diagrams.value = before;
      if (wasOpen && !store.isPhone) void fresh(store, row.id);
    },
    failedText: `No se pudo borrar el diagrama «${row.name}».`,
    savedText: `Se borró el diagrama «${row.name}».`,
  });
};

export const diagramActions = (store: Processes): DiagramActions => ({
  // CU-22: the new one opens in the editor, with its start event.
  create: async (draft) => {
    const id = await named(store, () => createDiagram(draft));
    if (!id) return;
    await fresh(store, id);
    store.isPageOpen.value = true;
    store.isEditing.value = true;
  },
  rename: async (draft) => {
    const opened = store.opened.value;
    if (!opened) return;
    const id = await named(store, () => renameDiagram({ id: opened.id, version: opened.version, ...draft }));
    if (!id) return;
    await fresh(store, id);
    showToast({ text: "Listo: se cambió el nombre.", isOk: true });
  },
  // RF-PN-07: saved as a new version; the current one goes to the earlier ones.
  restore: async ({ version, savedWhen }) => {
    const opened = store.opened.value;
    if (!opened) return;
    await restoreDiagram({ id: opened.id, version: opened.version, from: version });
    store.layer.value = null;
    await fresh(store, opened.id);
    showToast({ text: `Listo: el diagrama volvió a la versión ${versionWhenText(savedWhen)}.`, isOk: true });
  },
  remove: (row) => remove(store, row),
});
