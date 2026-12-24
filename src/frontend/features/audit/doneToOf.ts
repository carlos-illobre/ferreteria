// RF-AU-19 (S4 UI-15): «Hecho a» as the filter asks it, from its picked value «kind:id»: only the first colon parts
// them, because an id may have its own («Luz: local», a category named by its name).
import type { ActivityFilters } from "@shared/audit/types";

export const doneToOf = (value: string | null): ActivityFilters["doneTo"] => {
  if (!value) return null;
  const at = value.indexOf(":");
  return { kind: value.slice(0, at), id: value.slice(at + 1) };
};
