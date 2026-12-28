// CU-22 RF-PN-01 RF-PN-07 RF-PN-09: a new diagram, its name and description, going back to an earlier version and
// deleting it with «Deshacer» (RNF-08).
import * as v from "valibot";
import { canDo } from "@domain/Access/canDo";
import { diagramDraftSchema } from "@modules/bpmn/shared/diagramSchemas";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { HttpError } from "@lib/http/HttpError";
import type { DiagramRow, NewDiagram, VersionRow } from "@shared/processes/types";
import { createDiagram, deleteDiagram, renameDiagram, restoreDiagram } from "./api";
import type { Processes } from "./createProcesses";
import { diagramOf } from "./diagramOf";
import { tooManyText } from "./tooManyText";
import { listOf, ownWrite } from "./ownWrites";
import { versionWhenText } from "./versionWhenText";

export interface DiagramActions {
  create: (draft: NewDiagram) => Promise<void>;
  rename: (draft: NewDiagram) => Promise<void>;
  restore: (version: VersionRow) => Promise<void>;
  remove: (row: DiagramRow) => void;
}

const takenText = "Ya hay un diagrama con ese nombre.";

const fresh = async (store: Processes, id: string): Promise<void> => {
  const [list, diagram] = await Promise.all([listOf(store), diagramOf(id)]);
  store.diagrams.value = list;
  store.openId.value = id;
  store.opened.value = diagram;
};

// S6 SRV-6: renamed or saved by someone else since it was read.
const changedMeanwhileText =
  "Otra persona cambió este diagrama recién. Cerrá y volvé a abrirlo para ver cómo quedó.";

// RF-PN-01: a name is not repeated; the form says so and stays open. S6 SRV-2: so does it when there are as many
// diagrams as allowed.
const formProblems: Record<string, string> = {
  diagram_name_taken: takenText,
  too_many_diagrams: tooManyText,
  diagram_changed: changedMeanwhileText,
};

const formProblemOf = (error: unknown): string | undefined =>
  error instanceof HttpError && error.code ? formProblems[error.code] : undefined;

// S6 SRV-8: a name the server would refuse is said in the form, before sending it.
export const shownNameText = "Escribí el nombre con letras o números.";

const isShownName = (store: Processes, draft: NewDiagram): boolean => {
  const isFine = v.is(diagramDraftSchema, draft);
  store.nameProblem.value = isFine ? null : shownNameText;
  return isFine;
};

// The screen shows that it is saving a little late: asked again meanwhile, it is not sent twice.
const canSend = (store: Processes): boolean => !store.isSaving.value && canDo("processes.edit");

const named = async (
  store: Processes,
  draft: NewDiagram,
  ask: () => Promise<{ id: string }>,
): Promise<string | null> => {
  if (!canSend(store) || !isShownName(store, draft)) return null;
  store.isSaving.value = true;
  try {
    const { id } = await ask();
    store.layer.value = null;
    return id;
  } catch (error) {
    const problem = formProblemOf(error);
    if (!problem) throw error;
    store.nameProblem.value = problem;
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
  if (next) void diagramOf(next).then((diagram) => (store.opened.value = diagram));
};

// S6 SRV-6: the delete names the diagram as it was read; renamed or saved by someone else meanwhile, it comes back
// to the list and the screen says so.
const sendDelete = async (store: Processes, row: DiagramRow, key: string): Promise<void> => {
  const read = { name: row.name, description: row.description };
  try {
    await ownWrite(store, () => deleteDiagram({ id: row.id, version: row.version, read }, key));
  } catch (error) {
    if (!(error instanceof HttpError) || error.code !== "diagram_changed") throw error;
    store.removing.delete(row.id);
    store.diagrams.value = await listOf(store);
    showToast({ text: changedMeanwhileText, icon: "circle-alert" });
  } finally {
    store.removing.delete(row.id);
  }
};

// RF-PN-09: gone at once; «Deshacer» puts it back where it was, and after it the request goes out.
const remove = (store: Processes, row: DiagramRow): void => {
  if (!canDo("processes.delete")) return;
  const before = store.diagrams.value;
  const wasOpen = store.openId.value === row.id;
  store.diagrams.value = before.filter(({ id }) => id !== row.id);
  store.removing.add(row.id);
  if (wasOpen) closeRemoved(store);
  sendWithUndo({
    toast: { text: `Se borró el diagrama «${row.name}».`, icon: "trash-2" },
    send: (key) => sendDelete(store, row, key),
    undo: () => {
      store.removing.delete(row.id);
      store.diagrams.value = before;
      if (wasOpen && !store.isPhone) void fresh(store, row.id);
    },
    failedText: `No se pudo borrar el diagrama «${row.name}».`,
    savedText: `Se borró el diagrama «${row.name}».`,
  });
};

// RF-PN-07: saved as a new version; the current one goes to the earlier ones.
const restore = async (store: Processes, { version, savedWhen }: VersionRow): Promise<void> => {
  const opened = store.opened.value;
  if (!opened || !canDo("processes.edit")) return;
  await restoreDiagram({ id: opened.id, version: opened.version, from: version });
  store.layer.value = null;
  await fresh(store, opened.id);
  showToast({ text: `Listo: el diagrama volvió a la versión ${versionWhenText(savedWhen)}.`, isOk: true });
};

export const diagramActions = (store: Processes): DiagramActions => ({
  // CU-22: the new one opens in the editor, with its start event.
  create: (draft) =>
    ownWrite(store, async () => {
      const id = await named(store, draft, () => createDiagram(draft));
      if (!id) return;
      await fresh(store, id);
      store.isPageOpen.value = true;
      store.isEditing.value = true;
    }),
  rename: (draft) =>
    ownWrite(store, async () => {
      const opened = store.opened.value;
      if (!opened) return;
      const id = await named(store, draft, () =>
        renameDiagram({
          id: opened.id,
          version: opened.version,
          ...draft,
          read: { name: opened.name, description: opened.description },
        }),
      );
      if (!id) return;
      await fresh(store, id);
      showToast({ text: "Listo: se cambió el nombre.", isOk: true });
    }),
  restore: (version) => ownWrite(store, () => restore(store, version)),
  remove: (row) => remove(store, row),
});
