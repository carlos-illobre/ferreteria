// CU-02: what is typed in the search of Parámetros and which sections are open. All start folded: with every value in its
// summary, the whole screen is an index that fits without scrolling; a link may bring one open (/admin?section=exp).
import { useEffect, useState } from "preact/hooks";
import { focusBox } from "@modules/ui-kit/client/ui/FormCheck/focusBox";
import { cellsOf } from "@shared/admin/cellsOf";
import { boxIds } from "./boxIds";
import { paramGroupsHere } from "./shownParamGroups";
import { useAdmin } from "./useAdmin";

export interface ParamFolds {
  query: string;
  search: (query: string) => void;
  isOpen: (section: string) => boolean;
  toggle: (section: string, isOpen: boolean) => void;
  // RF-GE-14: «Guardar» with something not valid: its section opens, and the cursor goes to its box.
  showWrong: () => void;
}

const linked = (): string[] => {
  const section = new URLSearchParams(location.search).get("section");
  return section ? [section] : [];
};

// The first value not valid: its section and its box.
const useFirstWrong = (): [string, string] | null => {
  const { invalid, invalidPublic } = useAdmin();
  const cell = invalid.value[0];
  if (cell) {
    const group = paramGroupsHere.find(({ blocks }) => blocks.flatMap(cellsOf).includes(cell));
    return [group?.id ?? "", boxIds.param(cell.id)];
  }
  const id = invalidPublic.value[0];
  return id ? ["public", boxIds.publicData(id)] : null;
};

export const useParamFolds = (): ParamFolds => {
  const [query, search] = useState("");
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(linked()));
  const wrong = useFirstWrong();
  // The one a link opened, in sight.
  useEffect(
    () => document.querySelector("[data-params] details[open]")?.scrollIntoView({ block: "nearest" }),
    [],
  );
  const toggle = (section: string, isOpen: boolean): void =>
    setOpen(
      (before) => new Set([...[...before].filter((id) => id !== section), ...(isOpen ? [section] : [])]),
    );
  return {
    query,
    search,
    isOpen: (section) => open.has(section),
    toggle,
    showWrong: () => {
      if (!wrong) return;
      search("");
      toggle(wrong[0], true);
      setTimeout(() => focusBox(wrong[1]), 60);
    },
  };
};
