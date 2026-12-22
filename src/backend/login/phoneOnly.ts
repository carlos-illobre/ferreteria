// RF-US-02: the fingerprint is registered on the phone only; the computer has no reader.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";

export const phoneOnly = (c: Context<AppEnv>): void => {
  if (c.var.session.device !== "phone")
    throw new ApiError(403, "phone_only", "The fingerprint is registered on the phone.");
};
