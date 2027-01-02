// RF-PR-16, ADR-0065: the VAT columns of a product whose list, or delivery note, does not say its rate: the parameter «IVA»
// of Administración, and that it follows it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { readParams } from "./readParams";

export const generalVat = async (
  db: Kysely<Database>,
): Promise<{ vat_rate_e2: number; is_vat_general: 1 }> => ({
  vat_rate_e2: (await readParams(db)).vat / 100,
  is_vat_general: 1,
});
