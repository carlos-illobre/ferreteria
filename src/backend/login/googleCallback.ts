// Where Google sends the browser back, for signing in and for confirming (ADR-0031 §1, ADR-0047 §8).
import type { Context } from "hono";
import { siteOrigin } from "@modules/signin/server/siteOrigin";

export const googleCallback = (c: Context): string => `${siteOrigin(c).origin}/api/login/google/callback`;
