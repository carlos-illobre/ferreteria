// CU-02 RF-CF-02 RF-CF-04 RF-CF-16: what «Guardar cambios» sends, taken when it is tapped: only what changed, so another
// user's change to another value, or to another day, is not undone.
import { readParamValue } from "@shared/admin/paramValue";
import type { AdminPublicId } from "@shared/admin/publicSettings";
import type { ParamCell, ParamId, ParamValues, PublicData } from "@shared/admin/types";
import type { ChangedDay } from "@shared/shopHours/types";
import type { Admin } from "./createAdmin";
import { paramText } from "./paramText";

// Each goes in its own request, and may fail by itself.
export type ChangePart = "values" | "hours" | "publicData";

export interface ParamChanges {
  values: Partial<ParamValues>;
  // The values as their fields say them.
  texts: Partial<Record<ParamId, string>>;
  hours: ChangedDay[];
  publicData: Partial<PublicData>;
}

const byId = <T>(cells: ParamCell[], of: (cell: ParamCell) => T): Partial<Record<ParamId, T>> =>
  Object.fromEntries(cells.map((cell) => [cell.id, of(cell)]));

const pick = (data: PublicData, ids: AdminPublicId[]): Partial<PublicData> =>
  Object.fromEntries(ids.map((id) => [id, data[id]]));

export const changesOf = (store: Admin): ParamChanges => {
  const { changed, typed, changedDays, typedHours, typedPublic, changedPublic } = store;
  return {
    values: byId(changed.value, (cell) => readParamValue(cell, typed.value[cell.id]) as number),
    texts: byId(changed.value, ({ id }) => typed.value[id]),
    hours: changedDays.value.map((day) => ({ day, opening: typedHours.value[day] ?? null })),
    publicData: pick(typedPublic.value, changedPublic.value),
  };
};

// The values in use before those changes, for «Deshacer»; asked for before they are saved.
export const beforeOf = (store: Admin): ParamChanges => {
  const { changed, saved, changedDays, savedHours, savedPublic, changedPublic } = store;
  return {
    values: byId(changed.value, ({ id }) => saved.value[id]),
    texts: byId(changed.value, (cell) => paramText(cell, saved.value[cell.id])),
    hours: changedDays.value.map((day) => ({ day, opening: savedHours.value[day] ?? null })),
    publicData: pick(savedPublic.value, changedPublic.value),
  };
};

// The hours count as one.
export const countOf = ({ values, hours, publicData }: ParamChanges): number =>
  Object.keys(values).length + (hours.length ? 1 : 0) + Object.keys(publicData).length;

export const partsOf = ({ values, hours, publicData }: ParamChanges): ChangePart[] => [
  ...(Object.keys(values).length ? ["values" as const] : []),
  ...(hours.length ? ["hours" as const] : []),
  ...(Object.keys(publicData).length ? ["publicData" as const] : []),
];
