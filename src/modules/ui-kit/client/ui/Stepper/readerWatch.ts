// RF-TE-14: a barcode reader that types glues its characters, less than 50 ms from one to the next. Two glued can be a
// person's («12» in a hurry); three are a reader's.
const readerMs = 50;
const fewest = 3;

export interface Reading {
  // What was written in the box before the reader's first character; null: nothing.
  before: string | null;
  // Whole, once its Enter came.
  code: string | null;
}
// Key by key, with what is written in the box until now. null: a person's.
export type ReaderWatch = (event: KeyboardEvent, written: string | null) => Reading | null;

const isCharacter = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent): boolean =>
  key.length === 1 && !(altKey || ctrlKey || metaKey);

export const createReaderWatch = (): ReaderWatch => {
  let lastAt = -Infinity;
  let typed = "";
  let before: string | null = null;
  const add = (event: KeyboardEvent, isGlued: boolean, written: string | null): void => {
    if (!isGlued) [typed, before] = ["", written];
    typed += event.key;
    lastAt = event.timeStamp;
  };
  const end = (event: KeyboardEvent, isGlued: boolean): Reading | null => {
    const isEnd = event.key === "Enter" && isGlued && typed.length >= fewest;
    return isEnd ? { before, code: typed } : null;
  };
  return (event, written) => {
    const isGlued = event.timeStamp - lastAt < readerMs;
    if (!isCharacter(event)) return end(event, isGlued);
    add(event, isGlued, written);
    return typed.length < fewest ? null : { before, code: null };
  };
};
