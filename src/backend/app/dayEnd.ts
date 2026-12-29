// ADR-0023 §5: the last instant of a business day, in Argentina.
export const dayEnd = (day: string): Date => new Date(`${day}T23:59:59.999-03:00`);
