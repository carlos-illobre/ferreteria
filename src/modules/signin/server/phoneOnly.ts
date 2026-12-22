// RF-US-02: the fingerprint is registered on the phone only; the computer has no reader.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";

export const phoneOnly = <E extends SigninEnv>(c: Context<E>): void => {
  if (c.var.session.device !== "phone")
    throw new SigninError(403, "phone_only", "The fingerprint is registered on the phone.");
};
