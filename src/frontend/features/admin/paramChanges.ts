// CU-02 RF-CF-02 RF-CF-04 RF-CF-16: what «Guardar cambios» sends (only what changed: another user's change to another
// value is not undone) and how the screen shows what is in use once it answers.
import { readParamValue } from "@shared/admin/paramValue";
import type { PublicSettingId } from "@shared/admin/publicSettings";
import type { ParamValues, PublicData } from "@shared/admin/types";
import type { ShopHours } from "@shared/shopHours/shopHours";
import { saveParams, savePublicData, saveShopHours } from "./api";
import { textsOf, type Admin } from "./createAdmin";

// The hours only when a day changed; «Datos públicos» only those that changed.
export interface ParamChanges {
  values: Partial<ParamValues>;
  hours: ShopHours | null;
  publicData: Partial<PublicData> | null;
}

const pick = (data: PublicData, ids: PublicSettingId[]): Partial<PublicData> | null =>
  ids.length ? Object.fromEntries(ids.map((id) => [id, data[id]])) : null;

export const changesOf = (store: Admin): ParamChanges => ({
  values: Object.fromEntries(
    store.changed.value.map((cell) => [cell.id, readParamValue(cell, store.typed.value[cell.id]) as number]),
  ),
  hours: store.changedDays.value.length ? store.typedHours.value : null,
  publicData: pick(store.typedPublic.value, store.changedPublic.value),
});

// The values in use before the changes, for «Deshacer».
export const beforeOf = (store: Admin, changes: ParamChanges): ParamChanges => ({
  values: Object.fromEntries(
    Object.keys(changes.values).map((id) => [id, store.saved.value[id as keyof ParamValues]]),
  ),
  hours: changes.hours && store.savedHours.value,
  publicData:
    changes.publicData && pick(store.savedPublic.value, Object.keys(changes.publicData) as PublicSettingId[]),
});

export const countOf = ({ values, hours, publicData }: ParamChanges): number =>
  Object.keys(values).length + (hours ? 1 : 0) + Object.keys(publicData ?? {}).length;

interface InUse {
  values: ParamValues;
  hours: ShopHours;
  publicData: PublicData;
}

export const show = (store: Admin, { values, hours, publicData }: InUse, note: string): void => {
  store.saved.value = values;
  store.typed.value = textsOf(store.cells, values);
  store.savedHours.value = hours;
  store.typedHours.value = hours;
  store.savedPublic.value = publicData;
  store.typedPublic.value = publicData;
  store.idleNote.value = note;
};

// The requests at once; each answers what is in use.
export const saveChanges = async (
  store: Admin,
  { values, hours, publicData }: ParamChanges,
): Promise<void> => {
  const [savedValues, savedHours, savedPublic] = await Promise.all([
    Object.keys(values).length ? saveParams(values) : store.saved.value,
    hours ? saveShopHours(hours) : store.savedHours.value,
    publicData ? savePublicData(publicData) : store.savedPublic.value,
  ]);
  show(store, { values: savedValues, hours: savedHours, publicData: savedPublic }, "Guardado recién");
};
