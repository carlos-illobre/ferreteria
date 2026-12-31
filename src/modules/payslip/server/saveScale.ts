// RF-RS-20 to RF-RS-22: adds a pay scale, whole and confirmed, over the last one someone saw. The old one stays for its months. Its
// answer is the new version.
import { agreementId } from "../shared/agreementId";
import { type ScaleContent, scaleSchema } from "../shared/scaleContent";
import { checked } from "./checked";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { type OpenMonths, requireOpen } from "./requireOpen";

export const saveScale = async (
  { db, userId, now }: PayslipWrite,
  { seen, content }: { seen: number | null; content: unknown },
  { openFrom }: OpenMonths,
): Promise<number> => {
  const scale = checked(scaleSchema, content);
  const rows = await db.selectFrom("payslip_scale").select("content").execute();
  const written = rows.map((row) => (JSON.parse(row.content) as ScaleContent).from);
  await requireOpen(db, { ownerId: agreementId, from: scale.from, openFrom, written });
  const last = await db
    .selectFrom("payslip_scale")
    .select(({ fn }) => fn.max("version").as("version"))
    .executeTakeFirstOrThrow();
  if (last.version !== seen) throw payslipRefusals.changed();
  const version = Number(seen) + 1;
  await db
    .insertInto("payslip_scale")
    .values({ version, content: JSON.stringify(scale), saved_at: now, saved_by: userId })
    .execute();
  return version;
};
