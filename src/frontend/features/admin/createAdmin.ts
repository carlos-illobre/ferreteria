// CU-02 RF-CF-02..04, RF-US-01: the store of Administración: the values in use, what is typed, the categories and
// who may sign in.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { paramGroups } from "@shared/admin/paramGroups";
import { isParamValueValid } from "@shared/admin/paramValue";
import type { AdminData, AuthorizedUser, ParamCell, ParamId, ParamValues } from "@shared/admin/types";
import { paramText } from "./paramText";

export interface Admin {
  cells: ParamCell[];
  // The group in sight on the computer (the phone shows them all).
  group: Signal<string>;
  // The values in use, and the texts of the fields (what is typed).
  saved: Signal<ParamValues>;
  typed: Signal<Record<ParamId, string>>;
  isSaving: Signal<boolean>;
  // What the foot says when nothing is pending: «Sin cambios» or «Guardado recién».
  idleNote: Signal<string>;
  categories: Signal<string[]>;
  users: Signal<AuthorizedUser[]>;
  // Typed, valid and different from the value in use: what «Guardar cambios» saves.
  changed: ReadonlySignal<ParamCell[]>;
  invalid: ReadonlySignal<ParamCell[]>;
}

const cells: ParamCell[] = paramGroups
  .flatMap(({ blocks }) => blocks)
  .flatMap((block) => (block.type === "value" ? [block.cell] : block.type === "rows" ? block.cells : []));

// The fields show the values in use.
export const textsOf = (cells: ParamCell[], values: ParamValues): Record<ParamId, string> =>
  Object.fromEntries(cells.map((cell) => [cell.id, paramText(cell, values[cell.id])])) as Record<
    ParamId,
    string
  >;

const isChanged = (store: Admin, cell: ParamCell): boolean =>
  store.typed.value[cell.id] !== paramText(cell, store.saved.value[cell.id]);

// CU-02: every parameter with its value and its initial one; changes wait for «Guardar cambios».
export const createAdmin = (data: AdminData): Admin => {
  const store = {
    cells,
    group: signal("prices"),
    saved: signal(data.values),
    typed: signal(textsOf(cells, data.values)),
    isSaving: signal(false),
    idleNote: signal("Sin cambios"),
    categories: signal(data.categories),
    users: signal(data.users),
  } as Admin;
  const isValid = (cell: ParamCell): boolean => isParamValueValid(cell, store.typed.value[cell.id]);
  store.invalid = computed(() => cells.filter((cell) => !isValid(cell)));
  store.changed = computed(() => cells.filter((cell) => isValid(cell) && isChanged(store, cell)));
  return store;
};
