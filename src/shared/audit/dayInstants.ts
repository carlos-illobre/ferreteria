// RF-AU-19: whole business days in Buenos Aires (ADR-0023 §5) as instants: from the start of the first to the start
// of the day after the last, both included.
import { addDays } from "@modules/es-ar/shared/addDays";

const startOf = (day: string): string => new Date(`${day}T00:00:00.000-03:00`).toISOString();

export const dayInstants = (from: string, to: string): { from: string; to: string } => ({
  from: startOf(from),
  to: startOf(addDays(to, 1)),
});
