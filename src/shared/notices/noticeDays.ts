// Avisos por permiso (ADR-0047 §9): how many days a notice shows, a setting of Administración (stored in param, in
// ten-thousandths of a day like every parameter) with its initial value and its bounds.
export const noticeDays = { id: "noticeDays", initial: 7, min: 1, max: 60 } as const;

// The value in use: the stored one kept within the bounds, or the initial one.
export const noticeDaysOf = (stored: number | undefined): number =>
  stored === undefined ? noticeDays.initial : Math.min(noticeDays.max, Math.max(noticeDays.min, stored));
