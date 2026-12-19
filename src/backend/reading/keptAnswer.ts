// Tests only (ADR-0046): what a feature's save action kept as the example of a photo typed by hand (RF-GE-10).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const keptAnswer = async (db: Kysely<Database>, id: string): Promise<unknown> => {
  const { answer } = await db
    .selectFrom("ai_example")
    .select("answer")
    .where("id", "=", id)
    .executeTakeFirstOrThrow();
  return JSON.parse(answer as string) as unknown;
};
