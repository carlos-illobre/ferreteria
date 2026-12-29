// RF-RS-60 RNF-30: what a form says, as it is stored; null while something is missing or cannot be used.
import type { DatumField, Draft } from "./datumText";
import { fieldKinds } from "./fieldKinds";

export interface Written {
  content: unknown;
  until?: string;
}

const readField = ({ key, kind, isOptional }: DatumField, draft: Draft): unknown => {
  const typed = (draft[key] ?? "").trim();
  return typed === "" && isOptional ? null : fieldKinds[kind].read(typed);
};

export const contentOf = (fields: readonly DatumField[], draft: Draft): Written | null => {
  const asked = fields.filter(({ isAsked }) => isAsked?.(draft) ?? true);
  const read = asked.map((field) => [field.key, readField(field, draft)] as const);
  if (read.some(([, value]) => value === undefined)) return null;
  const { until, ...values } = Object.fromEntries(read);
  const content = "" in values ? values[""] : values;
  return typeof until === "string" ? { content, until } : { content };
};
