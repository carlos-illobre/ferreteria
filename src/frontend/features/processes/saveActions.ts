// CU-22 RF-PN-06 RF-PN-08 RF-PN-13: «Guardar» and what can come back: someone else saved it first («Guardar el mío
// como copia» or «Ver cómo quedó»), it was deleted, the room is full, or it did not reach the server («Reintentar»).
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { HttpError } from "@lib/http/HttpError";
import type { SavedAnswer } from "@shared/processes/types";
import { getProcessesData, saveDiagram } from "./api";
import type { Processes } from "./createProcesses";
import { diagramOf } from "./diagramOf";
import type { SaveTarget } from "./processesTypes";

export interface SaveActions {
  save: () => Promise<void>;
  saveAsCopy: () => Promise<void>;
  seeLatest: () => Promise<void>;
}

const savedText = "Listo: se guardó el diagrama.";

// The refusals that are not a retry: each says what happened and leaves the drawing on screen.
const refusals: Record<string, (store: Processes) => void> = {
  diagram_changed: (store) => (store.layer.value = "conflict"),
  // Deleted meanwhile: the editor says so, with «Guardar el mío como copia».
  diagram_not_found: (store) => {
    const id = store.openId.value;
    if (id) store.heard.value = { id, kind: "deleted", by: "Otra persona" };
  },
  diagrams_space_full: () =>
    void showToast({
      text: "Se llenó el lugar de los diagramas. Borrá diagramas que no uses.",
      icon: "circle-alert",
    }),
};

const refusalOf = (error: unknown): ((store: Processes) => void) | undefined =>
  error instanceof HttpError && error.code ? refusals[error.code] : undefined;

// What was saved becomes the open diagram, unedited, and the list shows it.
const settle = async (store: Processes, answer: SavedAnswer): Promise<void> => {
  store.edited.value = null;
  store.openId.value = answer.id;
  const [list, diagram] = await Promise.all([getProcessesData(), diagramOf(answer.id)]);
  store.diagrams.value = list.diagrams;
  store.opened.value = diagram;
};

const send = async (store: Processes, target: SaveTarget): Promise<SavedAnswer | null> => {
  const model = store.edited.value;
  if (!model) return null;
  try {
    return await saveDiagram(target, writeBpmn(model, "Ferrebress"));
  } catch (error) {
    const refusal = refusalOf(error);
    if (!refusal) throw error;
    refusal(store);
    return null;
  }
};

// RF-GE-02: what did not reach the server stays on screen, with «Reintentar».
const saveTo = async (
  store: Processes,
  target: SaveTarget,
  text: (answer: SavedAnswer) => string,
): Promise<void> => {
  store.isSaving.value = true;
  const attempt = async (): Promise<void> => {
    const answer = await send(store, target);
    if (!answer) return;
    await settle(store, answer);
    showToast({ text: text(answer), isOk: true });
  };
  await saveOrRetry(attempt, { text: "No se pudo guardar el diagrama.", retriedText: savedText });
  store.isSaving.value = false;
};

export const saveActions = (store: Processes): SaveActions => ({
  save: async () => {
    const opened = store.opened.value;
    if (opened) await saveTo(store, { id: opened.id, version: opened.version }, () => savedText);
  },
  // RF-PN-08: «<nombre> (copia)», opened with what is on screen.
  saveAsCopy: async () => {
    const opened = store.opened.value;
    store.layer.value = null;
    store.heard.value = null;
    if (opened) await saveTo(store, { copyOf: opened.id }, ({ name }) => `Listo: se guardó como «${name}».`);
  },
  // RF-PN-08: what is own is discarded; what was saved opens.
  seeLatest: async () => {
    const id = store.opened.value?.id;
    store.layer.value = null;
    store.heard.value = null;
    store.isEditing.value = false;
    store.edited.value = null;
    if (!id) return;
    store.opened.value = await diagramOf(id);
  },
});
