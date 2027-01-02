// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9: the lines of a page read after a cut, against the ones read before. Of the same photo, the page
// whole is what counts. Of another photo it may be another page: only when half of the lines of before are there is it the same
// one, so that they give their places and the ones it does not have go. Nothing goes because a photo had nothing.
import type { PlacedLine, ReadLine, SeenLine, SheetRow } from "./readLines";
import { isLikeOne, mayBeRepeated, sureTwins } from "./readTwins";

export type Now = "reading" | "cut" | "whole";

interface Before<L extends ReadLine> {
  before: SeenLine<L>[];
  // The rows nobody touched, by their id.
  untouched: ReadonlyMap<number, unknown>;
  // The one being read.
  photo: Blob;
}

interface Matched<L extends ReadLine> {
  // For each line read, the one it was.
  twins: (SeenLine<L> | undefined)[];
  // The ones with no line that stay, and the ones that go.
  left: SeenLine<L>[];
  gone: SeenLine<L>[];
  // own: the row it was, if it was there.
  mayRepeat: (one: PlacedLine, own?: SheetRow) => boolean;
  // Of another photo that is not of the same page.
  isAnother: boolean;
}

// A new one, or one that was in doubt already.
const isInDoubt = (own?: SheetRow): boolean => own?.mayRepeat !== false;
const isHalf = (some: number, all: number): boolean => some > 0 && some * 2 >= all;

export const matchUp = <L extends ReadLine>(
  { before, untouched, photo }: Before<L>,
  read: readonly L[],
  now: Now,
): Matched<L> => {
  const isOwn = (one?: SeenLine<L>): boolean => one?.photo === photo;
  const others = before.filter((one) => !isOwn(one));
  const all = sureTwins(before, read);
  const there = all.filter((twin) => twin && !isOwn(twin)).length;
  const isSamePage = now === "reading" || isHalf(there, others.length);
  const twins = isSamePage ? all : sureTwins(before.filter(isOwn), read);

  const mayGo = (one: SeenLine<L>): boolean => (isOwn(one) ? read.length > 0 : isSamePage);
  const isGone = (one: SeenLine<L>): boolean => now === "whole" && untouched.has(one.id) && mayGo(one);
  const rest = before.filter((one) => !twins.includes(one));
  const left = rest.filter((one) => !isGone(one));
  const ofPage = isSamePage ? left : left.filter(isOwn);
  const ofAnother = left.filter((one) => !isOwn(one));
  const mayRepeat: Matched<L>["mayRepeat"] = (one, own) =>
    now !== "reading" && ((isInDoubt(own) && mayBeRepeated(one, ofPage)) || isLikeOne(one.line, ofAnother));
  return { twins, left, gone: rest.filter(isGone), mayRepeat, isAnother: !isSamePage && others.length > 0 };
};
