// CU-02 RF-CF-02 RF-GE-02: each part of the changes in its own request; what the server answers is in use, so it is shown
// even when another part fails.
import { saveParams, savePublicData, saveShopHours } from "./api";
import type { Admin } from "./createAdmin";
import type { ChangePart, ParamChanges } from "./paramChanges";
import { showHours, showPublic, showValues } from "./showInUse";

export interface Sending {
  changes: ParamChanges;
  // «Descartar», or another «Guardar cambios», came after: the fields no longer say what was sent here.
  isOver: boolean;
}

const send: Record<ChangePart, (store: Admin, sending: Sending) => Promise<void>> = {
  values: async (store, sending) => {
    const inUse = await saveParams(sending.changes.values);
    showValues(store, inUse, sending.isOver ? undefined : sending.changes);
  },
  hours: async (store, sending) => {
    const inUse = await saveShopHours(sending.changes.hours);
    showHours(store, inUse, sending.isOver ? undefined : sending.changes);
  },
  publicData: async (store, sending) => {
    const inUse = await savePublicData(sending.changes.publicData);
    showPublic(store, inUse, sending.isOver ? undefined : sending.changes);
  },
};

export const sendPart = async (store: Admin, sending: Sending, part: ChangePart): Promise<void> => {
  await send[part](store, sending);
  store.idleNote.value = "Guardado recién";
};

// Those parts at once; it answers the ones that failed.
export const sendParts = async (
  store: Admin,
  sending: Sending,
  parts: ChangePart[],
): Promise<ChangePart[]> => {
  const results = await Promise.allSettled(parts.map((part) => sendPart(store, sending, part)));
  return parts.filter((_, at) => results[at]?.status === "rejected");
};
