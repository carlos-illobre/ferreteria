// CU-02: what is typed in the search of Parámetros and which sections are open. All start folded: with every value in its
// summary, the whole screen is an index that fits without scrolling; a link may bring one open (/admin?section=exp).
import { signal, type ReadonlySignal } from "@preact/signals";
import { cellsOf } from "@shared/admin/cellsOf";
import type { ParamGroup } from "@shared/admin/types";
import { boxIds } from "./boxIds";
import type { Admin } from "./createAdmin";
import { paramGroupsHere } from "./shownParamGroups";

export interface ParamFolds {
  query: ReadonlySignal<string>;
  search: (query: string) => void;
  isOpen: (section: string) => boolean;
  toggle: (section: string, isOpen: boolean) => void;
  // RF-GE-14: «Guardar cambios» with something not valid: its section opens with the search out of the way. Its box, to put the
  // cursor in; null when everything is valid.
  openWrong: () => string | null;
}

const sectionOf = (id: string): string | undefined =>
  paramGroupsHere.find(({ blocks }: ParamGroup) => blocks.flatMap(cellsOf).some((cell) => cell.id === id))
    ?.id;

// The first value not valid: its section and its box.
const firstWrong = ({ invalid, invalidDays, invalidPublic }: Admin): [string | undefined, string] | null => {
  const [cell] = invalid.value;
  if (cell) return [sectionOf(cell.id), boxIds.param(cell.id)];
  const [day] = invalidDays.value;
  if (day !== undefined) return ["hours", boxIds.day(day)];
  const [id] = invalidPublic.value;
  return id ? ["public", boxIds.publicData(id)] : null;
};

// `search`: the address's, with the section a link opens.
export const createParamFolds = (store: Admin, search: string): ParamFolds => {
  const query = signal("");
  const linked = new URLSearchParams(search).get("section");
  const open = signal<readonly string[]>(linked ? [linked] : []);
  const toggle = (section: string, isOpen: boolean): void => {
    const others = open.value.filter((id) => id !== section);
    open.value = isOpen ? [...others, section] : others;
  };
  return {
    query,
    search: (text) => (query.value = text),
    // Found, a section is open, and folding it there is not remembered.
    isOpen: (section) => Boolean(query.value.trim()) || open.value.includes(section),
    toggle: (section, isOpen) => {
      if (!query.value.trim()) toggle(section, isOpen);
    },
    openWrong: () => {
      const wrong = firstWrong(store);
      if (!wrong) return null;
      query.value = "";
      toggle(String(wrong[0]), true);
      return wrong[1];
    },
  };
};
