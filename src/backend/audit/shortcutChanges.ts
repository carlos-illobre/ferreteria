// CU-24 RF-AU-19: the keyboard shortcuts a person changed in one save, as Actividad says each: «Como viene» → «Alt + K».
// Each action goes by its id: the screens have the table of shortcuts, and name it (domain/Shortcuts/shortcutName).
import type { AuditEntryChange, AuditFieldChange } from "@modules/audit/shared/types";
import { comboText } from "@modules/shortcuts/shared/comboText";
import type { ActivityChange } from "@shared/audit/types";
import { factoryKeys } from "@shared/settings/factoryKeys";

const keysText = (keys: unknown): string => {
  if (keys === factoryKeys) return "Como viene";
  return typeof keys === "string" ? comboText(keys) : "Sin tecla";
};

type Action = readonly [string, AuditFieldChange];

// An entry sealed with one change per action: its key names it.
const ofOneAction = ({ key, kind, fields }: AuditEntryChange): Action => {
  const [before, after] = [fields["keys"]].flat() as unknown[];
  return [
    String(key?.["action"]),
    [kind === "insert" ? factoryKeys : before, kind === "delete" ? factoryKeys : after],
  ];
};

export const shortcutChanges = (change: AuditEntryChange): ActivityChange[] => {
  const actions =
    change.key?.["action"] === undefined ? Object.entries(change.fields) : [ofOneAction(change)];
  return actions.map(([shortcut, pair]) => {
    const [before, after] = pair as readonly [unknown, unknown];
    return {
      record: "Atajo de teclado",
      shortcut,
      fields: [{ name: "Tecla", before: keysText(before), after: keysText(after) }],
    };
  });
};
