// RF-CF-02 RF-GE-13: how the fields take what is in use, once the server answers or «Deshacer» is tapped. Only the ones
// nobody wrote in meanwhile: those that still say what was sent (`sent`) or, if they were not sent, what was in use.
import type { AdminPublicId } from "@shared/admin/publicSettings";
import type { ParamId, ParamValues, PublicData } from "@shared/admin/types";
import type { ShopHours } from "@shared/shopHours/shopHours";
import type { Admin } from "./createAdmin";
import { isSameDay } from "./isSameDay";
import type { ParamChanges } from "./paramChanges";
import { paramText } from "./paramText";

export const showValues = (store: Admin, answer: Partial<ParamValues>, sent?: ParamChanges): void => {
  const { typed, saved, cells } = store;
  // Only the ones this person may change come.
  const inUse = { ...saved.value, ...answer };
  const texts: Record<ParamId, string> = { ...typed.value };
  for (const cell of cells) {
    const untouched = sent?.texts[cell.id] ?? paramText(cell, saved.value[cell.id]);
    if (texts[cell.id] === untouched) texts[cell.id] = paramText(cell, inUse[cell.id]);
  }
  saved.value = inUse;
  typed.value = texts;
};

export const showHours = (store: Admin, inUse: ShopHours, sent?: ParamChanges): void => {
  const { typedHours, savedHours } = store;
  const untouched = [...savedHours.value];
  for (const { day, opening } of sent?.hours ?? []) untouched[day] = opening;
  typedHours.value = typedHours.value.map((typed, day) =>
    isSameDay(typed, untouched[day]) ? (inUse[day] ?? null) : typed,
  );
  savedHours.value = inUse;
};

export const showPublic = (store: Admin, inUse: PublicData, sent?: ParamChanges): void => {
  const { typedPublic, savedPublic } = store;
  const untouched = { ...savedPublic.value, ...sent?.publicData };
  const typed = { ...typedPublic.value };
  for (const id of Object.keys(typed) as AdminPublicId[])
    if (typed[id] === untouched[id]) typed[id] = inUse[id];
  savedPublic.value = inUse;
  typedPublic.value = typed;
};
