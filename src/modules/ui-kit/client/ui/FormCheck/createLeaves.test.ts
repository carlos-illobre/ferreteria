// RF-GE-14: when a box counts as left.
import { expect, it, vi } from "vitest";
import { createLeaves } from "./createLeaves";

it("RF-GE-14: with the keyboard, at once; with a tap, once it ended, so that nothing moves under the finger", () => {
  const onLeft = vi.fn();
  const leaves = createLeaves(onLeft);
  leaves.leave("one");
  expect(onLeft).toHaveBeenLastCalledWith("one");
  leaves.press();
  leaves.leave("two");
  expect(onLeft).toHaveBeenCalledOnce();
  leaves.release();
  expect(onLeft).toHaveBeenLastCalledWith("two");
  leaves.press();
  leaves.release();
  expect(onLeft).toHaveBeenCalledTimes(2);
});
