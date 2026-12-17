// RF-CO-02, RF-CO-04, ADR-0034 §4: the supplier a photo (a delivery note, an invoice) names, as the one of the list
// it names (isNamed); null when it names none, so the user picks it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { isNamed } from "./isNamed";

export interface NamedSupplier {
  id: string;
  name: string;
}

export const supplierNamed = async (
  db: Kysely<Database>,
  read: string | null,
): Promise<NamedSupplier | null> => {
  if (!read) return null;
  const suppliers = await db.selectFrom("supplier").select(["id", "name"]).orderBy("name").execute();
  return suppliers.find(({ name }) => isNamed(read, name)) ?? null;
};
