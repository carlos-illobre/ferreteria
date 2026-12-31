// RF-EM-04: the steps of a drawing over a picture.
import { expect, it } from "vitest";
import { type LineMark, drawings } from "./drawing";

const line = (x: number): LineMark => ({ kind: "line", size: 4, spots: [{ x, y: 0 }] });
const [one, two, other] = [line(1), line(2), line(3)];

it("RF-EM-04: undone, the drawing is the very one before; with nothing done, nothing happens", () => {
  const first = drawings.add(drawings.empty, one);
  const second = drawings.add(first, two);
  expect(second.marks).toEqual([one, two]);
  expect(drawings.undo(second)).toBe(first);
  expect(drawings.undo(drawings.undo(first))).toBe(drawings.empty);
});

it("RF-EM-04: a mark changes in its place or goes away, and all of them go at once; each is a step", () => {
  const both = drawings.add(drawings.add(drawings.empty, one), two);
  const changed = drawings.change(both, one, other);
  expect(changed.marks).toEqual([other, two]);
  const without = drawings.change(changed, other, null);
  expect(without.marks).toEqual([two]);
  const none = drawings.clear(without);
  expect(none.marks).toEqual([]);
  expect(drawings.undo(none)).toBe(without);
});
