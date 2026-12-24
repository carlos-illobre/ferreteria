// S5 SRV-10: where the next page of Anomalías starts, as the screen carries it: opaque text the server wrote (the
// module's cursor, in JSON, base64url). Anything else is refused: the screen only sends back what it was given.
import * as v from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AnomalyCursor } from "@modules/anomalies/server/pageAnomalies";

const cursorSchema = v.object({
  isOpen: v.boolean(),
  createdAt: v.pipe(v.string(), v.maxLength(40)),
  id: v.pipe(v.string(), v.maxLength(64)),
});

const write = (cursor: AnomalyCursor): string => Buffer.from(JSON.stringify(cursor)).toString("base64url");

const parsedJson = (text: string): unknown => {
  try {
    return JSON.parse(Buffer.from(text, "base64url").toString());
  } catch {
    return null;
  }
};

const read = (text: string): AnomalyCursor => {
  const cursor = v.safeParse(cursorSchema, parsedJson(text));
  if (!cursor.success) throw new ApiError(400, "invalid_query", "That page does not exist.");
  return cursor.output;
};

export const anomalyCursor = { write, read };
