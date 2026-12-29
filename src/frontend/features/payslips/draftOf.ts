// RF-RS-60: the form of a datum with what it says now; what is not known, empty.
import type { DatumField, Draft, Said } from "./datumText";
import { fieldKinds } from "./fieldKinds";

const valueIn = (key: string, { content, until }: Said): unknown => {
  if (key === "until") return until;
  return key === "" ? content : (content as Record<string, unknown> | null)?.[key];
};

export const draftOf = (fields: readonly DatumField[], said: Said): Draft =>
  Object.fromEntries(
    fields.map(({ key, kind }) => {
      const value = valueIn(key, said);
      return [key, value === null || value === undefined ? "" : fieldKinds[kind].write(value)];
    }),
  );
