// RF-CF-17 (ADR-0049 §6): the QR's seconds and the days a notice shows are security numbers of securityLimits.ts,
// never settings of param; the rows an earlier Administración may have stored for them go.
import type { Kysely } from "kysely";

interface Param {
  param: { id: string };
}

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await (db as Kysely<Param>).deleteFrom("param").where("id", "in", ["qr", "noticeDays"]).execute();
};
