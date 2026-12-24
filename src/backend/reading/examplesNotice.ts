// RF-GE-10, ADR-0052 §2: at start, the notice that the 20 photos for the AI test are in, once: when they were all kept
// before the notice existed (they were an anomaly then) and no notice of that kind was ever left.
import type { Kysely } from "kysely";
import { openNotice } from "@backend/app/openNotice";
import type { Database } from "@backend/db/schema";
import { exampleCounts } from "./keepExample";

const allExamples = Object.values(exampleCounts).reduce((sum, count) => sum + count, 0);

const countOf = async (db: Kysely<Database>): Promise<number> => {
  const { kept } = await db
    .selectFrom("ai_example")
    .select((eb) => eb.fn.countAll<number | string>().as("kept"))
    .where("answer", "is not", null)
    .executeTakeFirstOrThrow();
  return Number(kept);
};

const wasLeft = async (db: Kysely<Database>): Promise<boolean> =>
  Boolean(
    await db.selectFrom("permission_notice").select("id").where("kind", "=", "aiExamples").executeTakeFirst(),
  );

export const examplesNotice = async (db: Kysely<Database>, now: Date): Promise<void> => {
  if ((await countOf(db)) < allExamples || (await wasLeft(db))) return;
  await openNotice(db, { kind: "aiExamples", params: {}, now });
};
