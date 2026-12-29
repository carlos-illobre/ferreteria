// RF-RS-20 RF-RS-60 to RF-RS-63: confirms or changes a datum from a month on, in a new row: what an issued receipt read stays as it was.
// Its answer is the new version.
import * as v from "valibot";
import { monthSchema } from "../shared/amountSchemas";
import { type Contents, settings, type SettingId } from "../shared/settings";
import { type Proposal, proposeSetting } from "../shared/settingProposals";
import { readerFor } from "../shared/settingReader";
import { checked } from "./checked";
import { payslipRefusals } from "./payslipRefusals";
import { type OpenMonths, requireOpen } from "./requireOpen";
import type { PayslipWrite } from "./payslipWrite";
import { requireExtra } from "./requireExtra";
import { rowsOf } from "./rowsOf";
import { agreementId } from "../shared/agreementId";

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

// The bases are asked only of who is near them (RF-RS-22): nobody was issued a receipt with ones that nobody confirmed, so the first ones
// of a month change nothing issued, and whoever is near them can still have theirs.
const areUnreadBases = async (
  { db }: PayslipWrite,
  { ownerId, setting, from }: SettingChange,
): Promise<boolean> => {
  if (setting !== "bases") return false;
  const confirmed = db.selectFrom("payslip_setting").select("version").where("owner_id", "=", ownerId);
  const ofMonth = confirmed.where("setting", "=", setting).where("from_month", "=", from);
  return !(await ofMonth.executeTakeFirst());
};

const checkKind = async (
  write: PayslipWrite,
  { ownerId: employeeId, from }: SettingChange,
  kind: Contents["agreedKind"],
): Promise<void> => {
  if (kind.kind === "voluntary") await requireExtra(write, { employeeId, from }, kind);
};

export const saveSetting = async (
  write: PayslipWrite,
  asked: unknown,
  { openFrom }: OpenMonths,
): Promise<number> => {
  const change = checked(changeSchema, asked);
  const { ownerId, setting, from, seen } = change;
  await requireOwner(write, change);
  if (!(await areUnreadBases(write, change))) requireOpen(from, openFrom);
  await requireSeen(write, change);
  const given = checked(settings[setting].schema, change.content);
  if (setting === "agreedKind") await checkKind(write, change, given as Contents["agreedKind"]);
  const content = JSON.stringify(given);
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
