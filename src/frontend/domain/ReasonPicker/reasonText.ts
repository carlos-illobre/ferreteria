// The chip that asks to write the reason.
export const OTHER_REASON = "Otro";

// The reason to save: the one written for «Otro» (trimmed), else the chip's. Empty means none yet.
// Replaces features/sales/useReason.ts (which lowercases a chip's reason: `reason.toLowerCase()` stays
// there) and domain/WriteOff/useWriteOff.ts (why).
export const reasonText = (reason: string, other: string): string =>
  reason === OTHER_REASON ? other.trim() : reason;
