// RF-RS-60 RF-RS-61: what a screen needs of each datum the accountant fills in: how it is called, what it is for and what is asked.
import type { SelectOption } from "@modules/ui-kit/client/ui/Select/Select";

// What is typed or picked in a form, by field. The empty key is a datum that is a single value; «until», the last month it counts.
export type Draft = Readonly<Record<string, string>>;

export type FieldKind = "percent" | "money" | "count" | "hours" | "day" | "month" | "yesNo" | "pick" | "text";

export interface DatumField {
  key: string;
  label: string;
  kind: FieldKind;
  options?: SelectOption<string>[];
  // Left empty, it is an answer.
  isOptional?: boolean;
  // Kept as it is, without showing it.
  isKept?: boolean;
  isAsked?: (draft: Draft) => boolean;
}

export interface Said {
  content: unknown;
  until: string | null;
}

export interface DatumText {
  name: string;
  // How the list of what is missing calls it, when it says it another way.
  ask?: string;
  why: string;
  // What happens while it is empty, of one that may be.
  empty?: string;
  fields: readonly DatumField[];
  say: (said: Said) => string;
}
