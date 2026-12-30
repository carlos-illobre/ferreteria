// CU-02 RF-CF-02 RF-GE-02: each part of the changes in its own request; what the server answers is in use, so it is shown
// even when another part fails.
import { saveParams, savePublicData, saveShopHours } from "./api";
import type { Admin } from "./createAdmin";
import { partsOf, type ChangePart, type ParamChanges } from "./paramChanges";
import { markSaved, type Attempt } from "./saveAttempts";
import { showHours, showPublic, showValues } from "./showInUse";

// Sends a part; it answers how to show what is in use.
type Show = (store: Admin, sent?: ParamChanges) => void;
const send: Record<ChangePart, (changes: ParamChanges) => Promise<Show>> = {
  values: async ({ values }) => {
    const inUse = await saveParams(values);
    return (store, sent) => showValues(store, inUse, sent);
  },
  hours: async ({ hours }) => {
    const inUse = await saveShopHours(hours);
    return (store, sent) => showHours(store, inUse, sent);
  },
  publicData: async ({ publicData }) => {
    const inUse = await savePublicData(publicData);
    return (store, sent) => showPublic(store, inUse, sent);
  },
};

export const sendPart = async (attempt: Attempt, part: ChangePart): Promise<void> => {
  const { store, changes } = attempt;
  const show = await send[part](changes);
  show(store, attempt.isOver ? undefined : changes);
  store.idleNote.value = "Guardado recién";
  markSaved(attempt, part, changes);
};

// What is left of it, at once; it answers what is still left, because it failed.
export const sendLeft = async (attempt: Attempt): Promise<ChangePart[]> => {
  await Promise.allSettled(partsOf(attempt.changes).map((part) => sendPart(attempt, part)));
  return partsOf(attempt.changes);
};
