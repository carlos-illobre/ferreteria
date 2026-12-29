// The year somebody types with two digits or with four: «20» → 2020, «95» → 1995.
export const fullYear = (typed: string): string =>
  typed.length === 4 ? typed : `${Number(typed) < 70 ? "20" : "19"}${typed}`;
