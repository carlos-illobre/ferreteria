// RF-GE-07, RF-GE-10: what a screen's save action calls with the reading its document came from: a read photo
// ends (its photo goes, its record stays) and a photo typed by hand while no provider is chosen becomes an example
// with what was confirmed. Typed by hand without a photo (null), nothing.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { endReading, type EndedReading } from "./endReading";
import { keepExample, type ExampleAnswer } from "./keepExample";

export const confirmReading = async (
  c: Context<AppEnv>,
  reading: EndedReading | null,
  answer: () => Promise<ExampleAnswer> | ExampleAnswer,
): Promise<void> => {
  if (!reading) return;
  const { db, filesDir } = c.var;
  await endReading(db, filesDir, reading);
  const waiting = await db
    .selectFrom("ai_example")
    .select("id")
    .where("id", "=", reading.readingId)
    .where("answer", "is", null)
    .executeTakeFirst();
  if (waiting) await keepExample(db, { filesDir, id: waiting.id, now: c.var.clock() }, await answer());
};
