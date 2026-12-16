// The session token as the database keeps it (ADR-0031 §2): its SHA-256, so a copy of the database opens
// no session.
import { createHash } from "node:crypto";

export const hashToken = (token: string): string => createHash("sha256").update(token).digest("base64url");
