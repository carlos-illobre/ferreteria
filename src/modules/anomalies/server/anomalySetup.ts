// What the host gives the module once, when it plugs it in (ADR-0052 §7): its kinds, the refusal codes its screens
// never cause, the security numbers of the screen-error reports (RF-AN-07, defaultErrorLimits) and how it makes ids
// and business days. The time is passed on each call: the host's clock is per request.
import type { AnomalyKinds } from "../shared/types";

// RF-AN-07: security numbers. The host passes them from its own configuration, never from a screen.
export interface ErrorLimits {
  reportsPerSessionHour: number;
  newScreenErrorsPerDay: number;
  reportBytes: number;
}

export interface AnomalySetup {
  kinds: AnomalyKinds;
  suspiciousCodes: readonly string[];
  limits: ErrorLimits;
  newId(now: Date): string;
  dayOf(now: Date): string;
}
