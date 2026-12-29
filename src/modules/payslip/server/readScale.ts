// RF-RS-21 RF-RS-22: the pay scale of a month, whether someone confirmed it and when, and the version to write over.
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import type { ScaleContent } from "../shared/scaleContent";
import type { ScaleView } from "../shared/payrollViews";
import { scaleIn } from "../shared/settledValues";
import type { PayslipTables } from "./tables";

export const readScale = async (db: Kysely<PayslipTables>, month: Month): Promise<ScaleView> => {
  const rows = await db.selectFrom("payslip_scale").selectAll().orderBy("version", "desc").execute();
  const scales = rows.map(({ version, content }) => ({
    ...{ version, content: JSON.parse(content) as ScaleContent },
  }));
  const { state, scale } = scaleIn(scales, month);
  const used = rows[scales.findIndex(({ content }) => content === scale)];
  return { state, scale, version: rows[0]?.version ?? null, savedAt: used?.saved_at ?? null };
};
