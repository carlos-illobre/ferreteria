// The hash of this request's session token (ADR-0031 §2), as the database keeps it; of nothing without the cookie.
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { sessionCookie } from "./cookies";
import { hashToken } from "./hashToken";

export const tokenHashOf = (c: Context): string => hashToken(getCookie(c, sessionCookie) ?? "");
