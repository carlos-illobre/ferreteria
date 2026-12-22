// The board's parts handled outside Preact (lifted, flying and gap elements) take the classes of its stylesheet
// (CU-03, CU-17: the board's look while a card moves).
import { describe, expect, it } from "vitest";
import styles from "./Board.module.css";
import { boardClass } from "./boardClass";

describe("boardClass", () => {
  it("CU-03: a part takes the stylesheet's class of its name", () => {
    expect(["ghost", "gap", "float"].map(boardClass)).toEqual([
      styles["ghost"],
      styles["gap"],
      styles["float"],
    ]);
  });
});
