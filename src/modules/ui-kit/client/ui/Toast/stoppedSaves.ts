// S11 S-1: what the person was saving and stopped on its own screen, which says why (a sale whose prices changed): it is not
// saved, and only that screen can go on with it. By name, one of each.
import type { Unsaved } from "./waitingSends";

export interface StoppedSave extends Pick<Unsaved, "text" | "kind"> {
  // Whether the screen still has it to go on with.
  isThere: () => boolean;
}

export const stoppedSaves = new Map<string, StoppedSave>();

export const stoppedNow = (): Unsaved[] =>
  [...stoppedSaves].flatMap(([id, { text, kind, isThere }]) =>
    isThere() ? [{ id, text, kind, state: "failed" as const }] : [],
  );
