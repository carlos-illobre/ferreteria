// An action's body, checked against its Valibot schema of src/shared/<feature>/schemas.ts (ADR-0028 §3): the one
// place data is validated (ADR-0046 §3). A body that is not JSON or does not match answers 400.
import type { Context } from "hono";
import { safeParse, type GenericSchema, type InferOutput } from "valibot";
import type { AppEnv } from "./appEnv";
import { ApiError } from "./apiError";

export const validBody = async <S extends GenericSchema>(
  c: Context<AppEnv>,
  schema: S,
): Promise<InferOutput<S>> => {
  const body: unknown = await c.req.json().catch(() => undefined);
  const result = safeParse(schema, body);
  if (!result.success)
    throw new ApiError(400, "invalid_body", "The request does not have the expected data.");
  return result.output;
};
