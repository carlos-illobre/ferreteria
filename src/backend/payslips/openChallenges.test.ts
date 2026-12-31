// ADR-0063 §4: the challenges to open a receipt are signed, not kept: nobody pushes out another person's; each opens once and for a while.
import { expect, it } from "vitest";
import { createOpenChallenges } from "./openChallenges";

const at = (second: number): Date => new Date(Date.UTC(2026, 11, 16, 15, 0, second));
const textOf = (challenge: Uint8Array): string => Buffer.from(challenge).toString("base64url");

it("RF-RS-70: the first one asked for still serves after thousands more", () => {
  const challenges = createOpenChallenges(10_000);
  const first = textOf(challenges.make(at(0)));
  for (let more = 0; more < 5000; more += 1) challenges.make(at(1));
  expect(challenges.isOurs(first, at(9))).toBe(true);
});

it("RF-RS-70: only one of ours, whole and on time", () => {
  const challenges = createOpenChallenges(10_000);
  const made = challenges.make(at(0));
  const later = Uint8Array.from(made);
  later[5] = (later[5] ?? 0) ^ 1;
  const others = [
    ...[textOf(later), textOf(made.slice(1)), `${textOf(made)}=`, `${textOf(made)}AAAA`, "", "b3Rybw"],
    textOf(createOpenChallenges(10_000).make(at(0))),
  ];
  expect(others.filter((other) => challenges.isOurs(other, at(1)))).toEqual([]);
  expect(challenges.isOurs(textOf(made), at(10))).toBe(false);
});

it("RF-RS-70: each opens once", () => {
  const challenges = createOpenChallenges(10_000);
  const [one, two] = [textOf(challenges.make(at(0))), textOf(challenges.make(at(0)))];
  expect([challenges.spend(one, at(1)), challenges.spend(one, at(2))]).toEqual([true, false]);
  expect(challenges.spend(two, at(11))).toBe(true);
});
