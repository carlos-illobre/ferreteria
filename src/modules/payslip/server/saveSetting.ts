// RF-RS-20 RF-RS-60 to RF-RS-63: confirms or changes a datum from a month on, in a new row: what an issued receipt read stays as it was.
// Its answer is the new version.
import * as v from "valibot";
import { monthSchema } from "../shared/amountSchemas";
import type { Month } from "../shared/monthTypes";
import { settings, type SettingId } from "../shared/settings";
import { type Proposal, proposeSetting } from "../shared/settingProposals";
import { readerFor } from "../shared/settingReader";
import { checked } from "./checked";
import { PayslipError } from "./payslipError";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { rowsOf } from "./rowsOf";
import { agreementId } from "./tables";

const changeSchema = v.pipe(
  v.strictObject({
    ownerId: v.string(),
    setting: v.picklist(Object.keys(settings) as SettingId[]),
    from: monthSchema,
    // The version on the screen; null if there was none.
    seen: v.nullable(v.pipe(v.number(), v.safeInteger())),
    content: v.unknown(),
    // The last month it counts, if whoever writes it knows.
    until: v.optional(monthSchema),
  }),
  v.check(({ from, until }) => until === undefined || until >= from),
);
export type SettingChange = v.InferOutput<typeof changeSchema>;

// Whose it is has to be there, and be of the right kind.
const requireOwner = async ({ db }: PayslipWrite, { ownerId, setting }: SettingChange): Promise<void> => {
  const { owner } = settings[setting];
  const isThere =
    owner === "agreement"
      ? ownerId === agreementId
      : await db.selectFrom(`payslip_${owner}`).select("id").where("id", "=", ownerId).executeTakeFirst();
  if (!isThere) throw payslipRefusals.notFound();
};

const startedOnOf = async ({ db }: PayslipWrite, employeeId: string): Promise<string> => {
  const person = db.selectFrom("payslip_employee").select("started_on").where("id", "=", employeeId);
  return (await person.executeTakeFirst())?.started_on ?? "";
};

// What came proposed that month, if it is confirmed as it was: its source and its end are kept.
const confirmedProposal = async (
  write: PayslipWrite,
  { ownerId, setting, from: month }: SettingChange,
  content: string,
): Promise<Pick<Proposal, "until" | "source">> => {
  const rows = await rowsOf(write.db, [ownerId]);
  const startedOn = await startedOnOf(write, ownerId);
  const read = readerFor({ employee: { startedOn, leftOn: null }, rows, scales: [] }, month);
  const proposal = proposeSetting(setting, { month, startedOn, read: (other) => read(other).content });
  return proposal && JSON.stringify(proposal.content) === content ? proposal : { until: null, source: "" };
};

const requireSeen = async (
  { db }: PayslipWrite,
  { ownerId, setting, seen }: SettingChange,
): Promise<void> => {
  const row = await db
    .selectFrom("payslip_setting")
    .select(({ fn }) => fn.max("version").as("version"))
    .where("owner_id", "=", ownerId)
    .where("setting", "=", setting)
    .executeTakeFirstOrThrow();
  if (row.version !== seen) throw payslipRefusals.changed();
};

const requireOpen = (from: Month, openFrom: Month | null): void => {
  if (openFrom !== null && from < openFrom) {
    throw new PayslipError(409, "payslip_month_issued", "That month already has an issued receipt.");
  }
};

export const saveSetting = async (
  write: PayslipWrite,
  asked: unknown,
  // The first month without an issued receipt of theirs; null when there is none issued.
  { openFrom }: { openFrom: Month | null },
): Promise<number> => {
  const change = checked(changeSchema, asked);
  const { ownerId, setting, from, seen } = change;
  await requireOwner(write, change);
  requireOpen(from, openFrom);
  await requireSeen(write, change);
  const content = JSON.stringify(checked(settings[setting].schema, change.content));
  const { until, source } = await confirmedProposal(write, change, content);
  // The bases are of one month (RF-RS-22).
  const end = setting === "bases" ? from : (change.until ?? until);
  const version = Number(seen) + 1;
  await write.db
    .insertInto("payslip_setting")
    .values({
      ...{ owner_id: ownerId, setting, version, from_month: from, until_month: end, content, source },
      ...{ saved_at: write.now, saved_by: write.userId },
    })
    .execute();
  return version;
};
