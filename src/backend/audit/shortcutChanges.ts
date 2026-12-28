// CU-24 RF-AU-19: a keyboard shortcut a person changed, as Actividad says it: «Como viene» → «Alt + K». Its action goes by
// its id: the screens have the table of shortcuts, and name it (domain/Shortcuts/shortcutName).
import type { AuditEntryChange } from "@modules/audit/shared/types";
import { comboText } from "@modules/shortcuts/shared/comboText";
import type { ActivityChange } from "@shared/audit/types";

const factory = "Como viene";
const keysOf = (keys: unknown): string => (typeof keys === "string" ? comboText(keys) : "Sin tecla");

export const shortcutChange = ({ key, kind, fields }: AuditEntryChange): ActivityChange => {
  const [before, after] = [fields["keys"]].flat() as unknown[];
  return {
    record: "Atajo de teclado",
    shortcut: String(key?.["action"]),
    fields: [
      {
        name: "Tecla",
        before: kind === "insert" ? factory : keysOf(before),
        after: kind === "delete" ? factory : keysOf(after),
      },
    ],
  };
};
