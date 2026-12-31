// ADR-0034 §2 and §5, RF-CF-29: what a refusal of Google's API means. Its body only gives codes to tell one refusal from
// another (https://aistudio.google.com/docs/api-errors): its message is never kept nor shown.
import * as v from "valibot";
import { ReadingFault } from "./readingFault";

const word = v.optional(v.string(), "");
const detail = v.object({
  reason: word,
  violations: v.optional(v.array(v.object({ quotaId: word })), []),
});
const refusalSchema = v.object({
  error: v.object({ code: v.union([v.string(), v.number()]), details: v.optional(v.array(detail), []) }),
});

// The codes of a refusal, together: «429 GenerateRequestsPerDayPerProjectPerModel-FreeTier».
export const geminiCodes = async (response: Response): Promise<string> => {
  const body = v.safeParse(refusalSchema, await response.json().catch(() => null));
  if (!body.success) return "";
  const { code, details } = body.output.error;
  const inDetails = details.flatMap(({ reason, violations }) => [
    reason,
    ...violations.map(({ quotaId }) => quotaId),
  ]);
  return [code, ...inDetails].join(" ");
};

// Of the limits of the account; without any of these, a 429 is taken as too much demand.
const ownLimit = /quota_exceeded|rate_limit_exceeded|Per(Day|Minute)/i;

export const geminiFault = async (response: Response): Promise<ReadingFault> => {
  const message = `Google answered ${response.status}.`;
  if (response.status === 503) return new ReadingFault("saturated", message);
  if (response.status !== 429) return new ReadingFault("error", message);
  const isOwn = ownLimit.test(await geminiCodes(response));
  return new ReadingFault(isOwn ? "planLimit" : "saturated", message);
};
