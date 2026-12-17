// RF-CO-02, ADR-0034 §4: the supplier a photo names, as the one of the list it names (without case nor accents, one
// name inside the other); null when it names none, so the user picks it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { foldSearchText } from "@shared/catalog/foldSearchText";

export interface NamedSupplier {
  id: string;
  name: string;
}

const isNamed = (read: string, name: string): boolean => {
  const [one, other] = [foldSearchText(read.trim()), foldSearchText(name)];
  return one.includes(other) || other.includes(one);
};

export const supplierNamed = async (
  db: Kysely<Database>,
  read: string | null,
): Promise<NamedSupplier | null> => {
  if (!read?.trim()) return null;
  const suppliers = await db.selectFrom("supplier").select(["id", "name"]).orderBy("name").execute();
  return suppliers.find(({ name }) => isNamed(read, name)) ?? null;
};
