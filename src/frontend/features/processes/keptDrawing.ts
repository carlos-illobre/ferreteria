// RF-GE-04 RF-PN-06, ADR-0051 §3: the unsaved drawing of the editor is kept on the device while it changes
// (sessionStorage: this tab only), so «Actualizar» to a new version, or any reload, opens it again in the editor,
// over the version it was drawn on: if someone saved meanwhile, «Guardar» says so (RF-PN-08). What comes back is
// read again like any file, only with «Cambiar procesos» and only for the person who drew it (personValue, S6 UI-2).
// RNF-29: «Salir» forgets it, and nothing is kept after it (S6 UI-4).
import { effect } from "@preact/signals";
import { canDo } from "@domain/Access/canDo";
import { readBpmn } from "@modules/bpmn/shared/readBpmn";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import { personValue } from "@domain/KeptForPerson/personValue";
import { canvasLimits } from "./canvasLimits";
import { forgetKeptDrawing, keptDrawingKey } from "./forgetKeptDrawing";
import type { ProcessesStore } from "./ProcessesContext";

interface KeptDrawing {
  id: string;
  version: number;
  xml: string;
}

const isKept = (read: Partial<KeptDrawing> | null): read is KeptDrawing =>
  typeof read?.id === "string" && typeof read.version === "number" && typeof read.xml === "string";

// null: nothing was kept in this tab for whoever is in, or what was kept is not a drawing of this screen.
const keptDrawing = (): KeptDrawing | null => {
  try {
    const read = JSON.parse(personValue.read(keptDrawingKey) ?? "null") as Partial<KeptDrawing> | null;
    return isKept(read) ? read : null;
  } catch {
    return null;
  }
};

// Writes it on every change, and forgets it once nothing is unsaved, until the returned function stops it.
export const keepDrawing = (store: ProcessesStore): (() => void) =>
  effect(() => {
    const model = store.edited.value;
    const opened = store.opened.value;
    const kept = model &&
      opened && { id: opened.id, version: opened.version, xml: writeBpmn(model, "Ferrebress") };
    personValue.write(keptDrawingKey, kept ? JSON.stringify(kept) : null);
  });

// The kept drawing, if it can still be drawn here: of a diagram in the list, readable, and editable by this person.
const drawable = (store: ProcessesStore): { kept: KeptDrawing; read: ReturnType<typeof readBpmn> } | null => {
  const kept = keptDrawing();
  const isThere = kept !== null && store.diagrams.value.some(({ id }) => id === kept.id);
  if (!isThere || !canDo("processes.edit")) return null;
  return { kept, read: readBpmn(kept.xml, canvasLimits) };
};

// Opens the kept drawing in the editor, unsaved; false when there is none (and then nothing is kept any more).
export const recoverDrawing = async (store: ProcessesStore): Promise<boolean> => {
  const found = drawable(store);
  if (!found || !("model" in found.read)) {
    forgetKeptDrawing();
    return false;
  }
  await store.open(found.kept.id);
  const opened = store.opened.value;
  if (!opened) return false;
  store.opened.value = { ...opened, version: found.kept.version, xml: found.kept.xml };
  store.startEdit();
  store.changed(found.read.model);
  return true;
};
