// The key an error's signature is kept under (ADR-0052 §4, §5): its sha256, 16 hexadecimal characters.
import { createHash } from "node:crypto";

export const errorKey = (signature: string): string =>
  createHash("sha256").update(signature).digest("hex").slice(0, 16);
