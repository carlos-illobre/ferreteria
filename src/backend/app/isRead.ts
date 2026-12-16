// Methods that only read (ADR-0028 §2): they need no Origin check nor Idempotency-Key.
const reads = new Set(["GET", "HEAD", "OPTIONS"]);

export const isRead = (method: string): boolean => reads.has(method);
