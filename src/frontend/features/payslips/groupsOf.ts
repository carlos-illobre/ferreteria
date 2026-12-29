// Rows by what they share, in the order each group first appears.
export const groupsOf = <T>(rows: readonly T[], keyOf: (row: T) => string): (readonly [string, T[]])[] =>
  [...new Set(rows.map(keyOf))].map((key) => [key, rows.filter((row) => keyOf(row) === key)]);
