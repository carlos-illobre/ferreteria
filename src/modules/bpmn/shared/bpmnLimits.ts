// RF-PN-13: the module's five numbers, each with its initial value and the bounds the module accepts. The host keeps
// the four of security in its security file and the versions kept in its business settings, and passes them all
// through clampBpmnLimits, so a value out of range (or not a number) never reaches the reader or the server.
import type { BpmnLimits } from "./types";

const kib = 1024;
const mib = 1024 * kib;

export const defaultBpmnLimits: BpmnLimits = {
  maxBytes: 512 * kib,
  maxElements: 1000,
  maxTotalBytes: 25 * mib,
  maxDiagrams: 500,
  versionsKept: 20,
};

// maxBytes and maxElements stop at what the reader checks fast (ADR-0051 §10); versionsKept, at RF-PN-13's 0 to 50.
export const bpmnLimitBounds: Record<keyof BpmnLimits, { min: number; max: number }> = {
  maxBytes: { min: 64 * kib, max: 2 * mib },
  maxElements: { min: 100, max: 5000 },
  maxTotalBytes: { min: 5 * mib, max: 500 * mib },
  maxDiagrams: { min: 1, max: 5000 },
  versionsKept: { min: 0, max: 50 },
};

const clamp = (key: keyof BpmnLimits, value: number): number => {
  const { min, max } = bpmnLimitBounds[key];
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : defaultBpmnLimits[key];
};

export const clampBpmnLimits = (limits: BpmnLimits): BpmnLimits => ({
  maxBytes: clamp("maxBytes", limits.maxBytes),
  maxElements: clamp("maxElements", limits.maxElements),
  maxTotalBytes: clamp("maxTotalBytes", limits.maxTotalBytes),
  maxDiagrams: clamp("maxDiagrams", limits.maxDiagrams),
  versionsKept: clamp("versionsKept", limits.versionsKept),
});
