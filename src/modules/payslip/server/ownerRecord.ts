// RF-RS-60: what is stored about one owner (an employee, a business or the agreement), and of which kind it is.
import type { Kysely } from "kysely";
import type { OwnerKind } from "../shared/settings";
import type { PayrollRecord } from "../shared/settledRows";
import { payslipRefusals } from "./payslipRefusals";
import { rowsOf } from "./rowsOf";
import { staffOf } from "./staffOf";
import { stayOf } from "./stayOf";
import { agreementId } from "../shared/agreementId";
import type { PayslipTables } from "./tables";

const kindOf = async (db: Kysely<PayslipTables>, id: string): Promise<OwnerKind> => {
  if (id === agreementId) return "agreement";
  for (const kind of ["employee", "business"] as const) {
    const row = db.selectFrom(`payslip_${kind}`).select("id").where("id", "=", id);
    if (await row.executeTakeFirst()) return kind;
  }
  throw payslipRefusals.notFound();
};

export const ownerRecord = async (
  db: Kysely<PayslipTables>,
  id: string,
): Promise<{ kind: OwnerKind; record: PayrollRecord }> => {
  const kind = await kindOf(db, id);
  const { startedOn, ...stay } = (await stayOf(db, id)) ?? { startedOn: "" };
  return {
    kind,
    record: {
      ...{ employee: { ...stay, startedOn, leftOn: null }, staff: await staffOf(db, id) },
      ...{ rows: await rowsOf(db, [id]), scales: [] },
    },
  };
};
