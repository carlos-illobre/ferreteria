// An action's body, checked against its Valibot schema (ADR-0028 §3): the one place data is validated
// (ADR-0046 §3). A body that is not JSON or does not match answers 400 invalid_body.
import type { Context } from "hono";
import { safeParse, type GenericSchema, type InferOutput } from "valibot";
import { guardCodes } from "../shared/protocol";
import { ApiError } from "./apiError";

export const validBody = async <S extends GenericSchema>(c: Context, schema: S): Promise<InferOutput<S>> => {
  const body: unknown = await c.req.json().catch(() => undefined);
  const result = safeParse(schema, body);
  if (!result.success)
    throw new ApiError(400, guardCodes.invalidBody, "The request does not have the expected data.");
  return result.output;
};
