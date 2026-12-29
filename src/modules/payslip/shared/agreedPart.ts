// RF-RS-57: what is added to the scale: worked out, or the one confirmed as voluntary; null when no pay was agreed.
import type { AgreedExtra } from "./agreedExtra";
import type { MonthFacts, ValueId } from "./monthTypes";

export type AgreedPart = AgreedExtra | { extra: number; isBelowScale: boolean } | null;

// The values that kept it from being worked out.
export const lackedBy = (agreed: AgreedPart): readonly ValueId[] =>
  agreed && "missing" in agreed ? (agreed.missing ?? []) : [];

// The month without news it was worked out on, if it was: what mattered there matters in this one.
export const usualOf = (agreed: AgreedPart): MonthFacts[] =>
  agreed && "usual" in agreed ? [agreed.usual] : [];
