// An action's body, checked against its Valibot schema (ADR-0028 §3): the one place data is validated
// (ADR-0046 §3). A body not sent as JSON or that lacks the shape the schema says (a field missing, of another type, a
// choice that does not exist) answers 400 invalid_body: no screen sends it. One with the right shape and a value out
// of its bounds (a text too long, an amount too big, an email mistyped), which a person may well type, answers 400
// invalid_value: a length, an amount, an empty text, an email, or a rule that says it is over what is typed (typedText).
// Any other rule broken (the name of a file the server gave, an address of the app, an action without lines) is
// invalid_body.
import type { Context } from "hono";
import { safeParse, type BaseIssue, type GenericSchema, type InferOutput } from "valibot";
import { guardCodes } from "../shared/protocol";
import { typedText } from "../shared/typedText";
import { ApiError } from "./apiError";

// A JSON body was read whole before asking who sends it (bodyLimit); under a file's type it would not have been.
const isJson = (c: Context): boolean => c.req.header("Content-Type")?.startsWith("application/json") === true;

const typedRules = new Set([
  ...["max_length", "non_empty", "email"],
  ...["min_value", "max_value", "gt_value", "lt_value"],
]);

// A choice between schemas (union) fails with the issues of each inside.
const isOfValue = ({ type, message, issues }: BaseIssue<unknown>): boolean =>
  typedRules.has(type) || message === typedText || Boolean(issues?.every(isOfValue));

export const validBody = async <S extends GenericSchema>(c: Context, schema: S): Promise<InferOutput<S>> => {
  const body: unknown = isJson(c) ? await c.req.json().catch(() => undefined) : undefined;
  const result = safeParse(schema, body);
  if (result.success) return result.output;
  if (result.issues.every(isOfValue))
    throw new ApiError(400, guardCodes.invalidValue, "A value is out of its bounds.");
  throw new ApiError(400, guardCodes.invalidBody, "The request does not have the expected data.");
};
