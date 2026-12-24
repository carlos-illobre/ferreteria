// The name of «Guardar el mío como copia» (RF-PN-08): «<nombre> (copia)», or «(copia 2)», «(copia 3)»… when that one
// is taken, compared as the module compares names (no case nor accents). The name is cut so the whole fits the
// module's 80 letters.
import type { Kysely } from "kysely";
import { diagramNameKey } from "@modules/bpmn/server/diagramNameKey";
import type { BpmnTables } from "@modules/bpmn/server/tables";
import { diagramNameMax } from "@modules/bpmn/shared/diagramSchemas";

// Cut by whole characters (S6 SRV-8): half an emoji would be stored as another character, and the next copy's name
// would no longer match it.
const cut = (name: string, room: number): string => {
  let kept = "";
  for (const character of name) {
    if (kept.length + character.length > room) break;
    kept += character;
  }
  return kept;
};

const named = (name: string, suffix: string): string =>
  `${cut(name, diagramNameMax - suffix.length).trimEnd()}${suffix}`;

export const copyName = async (db: Kysely<BpmnTables>, name: string): Promise<string> => {
  const rows = await db.selectFrom("bpmn_diagram").select("name_key").execute();
  const taken = new Set(rows.map(({ name_key }) => name_key));
  let number = 1;
  let candidate = named(name, " (copia)");
  while (taken.has(diagramNameKey(candidate))) {
    number += 1;
    candidate = named(name, ` (copia ${number})`);
  }
  return candidate;
};
