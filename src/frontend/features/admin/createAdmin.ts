// CU-02 RF-CF-02..04, RF-US-01, RF-CF-16: the store of Administración: the values in use, what is typed, «Datos públicos», the categories and
// who may sign in.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { isParamValueValid } from "@shared/admin/paramValue";
import { cellsOf } from "@shared/admin/cellsOf";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { AdminParts, AuthorizedUser, ParamCell, ParamId, ParamValues } from "@shared/admin/types";
import type { ExampleGroup } from "@shared/reading/types";
import type { PermissionNotice } from "@shared/notices/types";
import type { RoleChoice } from "@shared/roles/types";
import { initialShopHours, type ShopHours } from "@shared/shopHours/shopHours";
import { isSameDay } from "./isSameDay";
import { paramGroupsHere } from "./shownParamGroups";
import { paramText } from "./paramText";
import { publicDataSignals, type PublicDataSignals } from "./publicDataSignals";

// RF-CF-16: with «Datos públicos», saved with the parameters.
export interface Admin extends PublicDataSignals {
  cells: ParamCell[];
  // The values in use, and the texts of the fields (what is typed).
  saved: Signal<ParamValues>;
  typed: Signal<Record<ParamId, string>>;
  // RF-CF-04: the shop's hours in use, and as the fields show them.
  savedHours: Signal<ShopHours>;
  typedHours: Signal<ShopHours>;
  isSaving: Signal<boolean>;
  // What the foot says when nothing is pending: «Sin cambios» or «Guardado recién».
  idleNote: Signal<string>;
  categories: Signal<string[]>;
  users: Signal<AuthorizedUser[]>;
  // CU-19 RF-US-18: the roles that can be given; null for whoever may not see them (ADR-0047 §3).
  roles: RoleChoice[] | null;
  // RF-US-38: how many times somebody's roles were saved from here: what they can do is asked again.
  roleSaves: Signal<number>;
  // ADR-0047 §3: each part only for whoever may see it: the shop's hours and who may sign in.
  hasHours: boolean;
  hasUsers: boolean;
  // ADR-0047 §9: the notices by permission the server sent this person (RF-US-21).
  notices: PermissionNotice[];
  // RF-GE-10 ADR-0052 §2: the photos for the AI test by kind; empty while there are none or without «Parámetros del sistema».
  aiExamples: Signal<ExampleGroup[]>;
  // Typed, valid and different from the value in use: what «Guardar cambios» saves.
  changed: ReadonlySignal<ParamCell[]>;
  invalid: ReadonlySignal<ParamCell[]>;
  // RF-CF-04: the days of the hours that changed, and those that close before they open.
  changedDays: ReadonlySignal<number[]>;
  invalidDays: ReadonlySignal<number[]>;
  // What «Guardar cambios» saves, and what is typed and not valid.
  pendingCount: ReadonlySignal<number>;
  invalidCount: ReadonlySignal<number>;
}

const cellsHere: ParamCell[] = paramGroupsHere.flatMap(({ blocks }) => blocks).flatMap(cellsOf);

// The fields show the values in use.
export const textsOf = (cells: ParamCell[], values: ParamValues): Record<ParamId, string> =>
  Object.fromEntries(cells.map((cell) => [cell.id, paramText(cell, values[cell.id])])) as Record<
    ParamId,
    string
  >;

const isChanged = (store: Admin, cell: ParamCell): boolean =>
  store.typed.value[cell.id] !== paramText(cell, store.saved.value[cell.id]);

const initialValues = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;

const days = [0, 1, 2, 3, 4, 5, 6];

// RF-CF-04: the hours' signals, from what is in use.
const hoursOf = (store: Admin, hours: ShopHours = initialShopHours): void => {
  const savedHours = (store.savedHours = signal(hours));
  const typedHours = (store.typedHours = signal(hours));
  store.changedDays = computed(() =>
    days.filter((day) => !isSameDay(typedHours.value[day], savedHours.value[day])),
  );
  store.invalidDays = computed(() =>
    days.filter((day) => {
      const opening = typedHours.value[day];
      return Boolean(opening && opening.opens >= opening.closes);
    }),
  );
  store.pendingCount = computed(
    () =>
      store.changed.value.length +
      store.changedDays.value.filter((day) => !store.invalidDays.value.includes(day)).length +
      store.changedPublic.value.length,
  );
  store.invalidCount = computed(
    () => store.invalid.value.length + store.invalidDays.value.length + store.invalidPublic.value.length,
  );
};

// ADR-0047 §3: the parts the server sends only to whoever may see them, empty when left out.
const partsOf = (data: AdminParts): Pick<Admin, "categories" | "users" | "roles"> => ({
  categories: signal(data.categories ?? []),
  users: signal(data.users ?? []),
  roles: data.roles ?? null,
});

// ADR-0047 §9 RF-GE-10: the notices, and the photos for the AI test.
const shownOf = (data: AdminParts): Pick<Admin, "notices" | "aiExamples"> => ({
  notices: data.notices ?? [],
  aiExamples: signal(data.aiExamples ?? []),
});

// CU-02: every parameter with its value and its initial one; changes wait for «Guardar cambios».
export const createAdmin = (data: AdminParts): Admin => {
  const values = { ...initialValues, ...data.values };
  // Only the ones the server sent: the ones this person may change.
  const cells = cellsHere.filter(({ id }) => data.values?.[id] !== undefined);
  const store = {
    cells,
    saved: signal(values),
    typed: signal(textsOf(cells, values)),
    isSaving: signal(false),
    idleNote: signal("Sin cambios"),
    ...partsOf(data),
    roleSaves: signal(0),
    ...shownOf(data),
    hasHours: Boolean(data.shopHours),
    hasUsers: Boolean(data.users),
    ...publicDataSignals(data.publicData),
  } as Admin;
  const isValid = (cell: ParamCell): boolean => isParamValueValid(cell, store.typed.value[cell.id]);
  store.invalid = computed(() => cells.filter((cell) => !isValid(cell)));
  store.changed = computed(() => cells.filter((cell) => isValid(cell) && isChanged(store, cell)));
  hoursOf(store, data.shopHours);
  return store;
};
