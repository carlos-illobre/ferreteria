// RF-RS-09: a day or a month as it is shown once the cursor leaves its box: «12122026» → «12/12/2026». What cannot be read, and
// what is neither, stays as it was typed.
import { fieldKinds } from "./fieldKinds";

export type Checked = "taxId" | "day" | "month";

export const tidied = (kind: Checked, typed: string): string => {
  if (kind === "taxId") return typed;
  const { read, write } = fieldKinds[kind];
  const value = read(typed);
  return value === undefined ? typed : write(value);
};
