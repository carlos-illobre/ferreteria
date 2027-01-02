// RF-CF-34: the difference between both ways, in plain words.
import { describe, expect, it } from "vitest";
import type { SpaceEstimate } from "@shared/backup/estimateSpace";
import { savingText } from "./savingText";

const MB = 1_000_000;
const estimate = (today: number, inAYear: number, isGuess = false): SpaceEstimate => ({
  ...{ copies: 1, database: 0, files: [], isGuess },
  ...{ today: today * MB, inAYear: inAYear * MB },
});

describe("savingText", () => {
  it.each([
    [estimate(300, 400), "Con incrementales se ahorran unos 200 MB hoy y 250 MB en un año."],
    [
      estimate(300, 400, true),
      "Con incrementales se ahorran unos 200 MB hoy y 250 MB en un año. Es una cuenta aproximada: todavía no se hizo ninguna.",
    ],
    [estimate(500, 600), "Con estos números, las incrementales no ahorran lugar."],
    [estimate(400, 660), "Con estos números, las incrementales no ahorran lugar."],
  ])("RF-CF-34: %#", (incremental, text) => {
    expect(savingText({ full: estimate(500, 650), incremental })).toBe(text);
  });
});
