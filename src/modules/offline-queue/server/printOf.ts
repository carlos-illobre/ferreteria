// ADR-0060 §5: what tells an entry from any other content in its place: the SHA-256 of what arrived.
import { createHash } from "node:crypto";
import type { SealedEntry } from "../shared/types";

export const printOf = ({ iv, sealed }: SealedEntry): string =>
  createHash("sha256").update(`${iv}|${sealed}`).digest("base64url");
