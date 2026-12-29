// The version to write over: the last one written, whatever month it counts from; null when there is none.
export const lastVersion = (rows: readonly { version: number }[]): number | null =>
  rows.reduce<number | null>((last, { version }) => Math.max(last ?? 0, version), null);
