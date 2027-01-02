// ADR-0047 §3: the kind of document of a reading, or of a photo waiting to be an example (RF-GE-10), to ask for the
// permission of the screen that took it; undefined when there is none.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { DocumentKind } from "@shared/reading/types";

export const kindOfReading = async (db: Kysely<Database>, id: string): Promise<DocumentKind | undefined> => {
  const [reading, example] = await Promise.all([
    db
      .selectFrom("ai_reading")
      .select("kind")
      .where("id", "=", id)
      // That one has no photo nor screen.
      .where("kind", "!=", "listRecipe")
      .$narrowType<{ kind: DocumentKind }>()
      .executeTakeFirst(),
    db.selectFrom("ai_example").select("kind").where("id", "=", id).executeTakeFirst(),
  ]);
  return (reading ?? example)?.kind;
};
