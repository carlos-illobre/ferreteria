// CU-10 CU-13 RF-VE-05 RF-CO-02 RF-GE-09, ADR-0034 §9: the lines of a paper put on the sheet as they are read, always at its end, so nothing over
// them moves. Read again after a cut (the same photo or another of the same page), each line that was there before gives its place to
// the new one (readTwins), but not one the person corrected, nor one they took out, which does not come back. Until the whole page is
// read nothing of the try before goes: a second cut leaves no fewer. Of another photo it may be another
// page (matchUp). What a person typed or already had is never touched.
import type { Signal } from "@preact/signals";
import { matchUp, type Now } from "./matchUp";
import type { ReadLine, SeenLine, SheetRow } from "./readLines";

export interface Sheet<L extends ReadLine, R extends SheetRow> {
  rows: Signal<R[]>;
  // The rows of the last paper read.
  seen: Signal<SeenLine<L>[]>;
}

export interface SheetRead<L extends ReadLine, R extends SheetRow> extends Sheet<L, R> {
  photo: Blob;
  rowOf: (line: L) => R;
  // The same boxes, its ids: only what changed is drawn again.
  inPlaceOf: (row: R, place: R) => R;
}

const asText = (row: SheetRow): string => JSON.stringify(row);

// As the page has them, each in a place where one of them was.
const inPageOrder = <L extends ReadLine, R extends SheetRow>({
  rows,
  seen,
  photo,
}: SheetRead<L, R>): void => {
  const ofPhoto = seen.value.filter((one) => one.photo === photo);
  const places = new Map(ofPhoto.map(({ id, at }) => [id, at]));
  const placeOf = ({ id }: R): number => places.get(id) as number;
  const ofPage = rows.value.filter(({ id }) => places.has(id)).sort((a, b) => placeOf(a) - placeOf(b));
  rows.value = rows.value.map((row) => (places.has(row.id) ? (ofPage.shift() as R) : row));
};

// In the boxes they have, or under everything; the ones gone, out.
interface Drawn<R> {
  shown: Map<number, R>;
  gone: Set<number>;
  // As they were before this reading.
  was: Map<number, R>;
}

const draw = <R extends SheetRow>(all: Signal<R[]>, { shown, gone, was }: Drawn<R>): void => {
  const rows = all.value.filter(({ id }) => shown.has(id) || !gone.has(id));
  const there = new Set(rows.map(({ id }) => id));
  all.value = [
    ...rows.map((row) => shown.get(row.id) ?? was.get(row.id) ?? row),
    ...[...shown.values()].filter(({ id }) => !there.has(id)),
  ];
};

// What the tries before left: each one, and the rows nobody touched since, by their id.
const readBefore = <L extends ReadLine, R extends SheetRow>({ rows, seen }: Sheet<L, R>) => {
  const texts = new Map(seen.value.map(({ id, text }) => [id, text]));
  const untouched = rows.value.filter((row) => texts.get(row.id) === asText(row));
  return { before: seen.value, untouched: new Map(untouched.map((row) => [row.id, row])) };
};

export interface PaperOnSheet<L> {
  add: (line: L) => void;
  // It broke, or was stopped: what came stays with what was there.
  cut: () => void;
  // The whole page, which is what counts. Whether it was of another page than the one before.
  settle: (lines: readonly L[]) => boolean;
}

export const paperOnSheet = <L extends ReadLine, R extends SheetRow>(
  sheet: SheetRead<L, R>,
): PaperOnSheet<L> => {
  const { rows, photo, rowOf, inPlaceOf } = sheet;
  const { before, untouched } = readBefore(sheet);
  const lines: L[] = [];
  // The boxes of this reading, by their place in the page.
  const boxes: R[] = [];
  const boxAt = (at: number, row: R): R => (boxes[at] ??= row);

  const show = (read: readonly L[], now: Now): boolean => {
    const { twins, left, gone, mayRepeat, isAnother } = matchUp({ before, untouched, photo }, read, now);
    const shown = new Map<number, R>();
    const seen = read.map((line, at): SeenLine<L> => {
      const twin = twins[at];
      const own = twin && untouched.get(twin.id);
      // Corrected or taken out by the person: theirs is the one that counts.
      if (twin && !own) return { ...twin, line, at, photo };
      const row = rowOf(line);
      const placed = {
        ...inPlaceOf(row, own ?? boxAt(at, row)),
        mayRepeat: mayRepeat({ line, at }, own),
      };
      shown.set(placed.id, placed);
      return { id: placed.id, text: asText(placed), line, at, photo };
    });
    const out = [...Object.values(boxes), ...gone].map(({ id }) => id);
    draw(rows, { shown, gone: new Set(out), was: untouched });
    sheet.seen.value = [...left, ...seen];
    if (now === "whole") inPageOrder(sheet);
    return isAnother;
  };
  return {
    add: (line) => {
      lines.push(line);
      show(lines, "reading");
    },
    cut: () => void show(lines, "cut"),
    settle: (whole) => show(whole, "whole"),
  };
};
