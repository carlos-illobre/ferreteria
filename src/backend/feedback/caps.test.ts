// RNF-30, S11 SRV-1: what anyone may do to the reports they see has its cap by account and hour, tried or done.
import { expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { codeOf, twoPeople } from "./feedbackFixtures";

const { savesPerAccountHour, commentsPerAccountHour } = securityLimits;

it.each([
  ["comment", commentsPerAccountHour, { reportId: "nope", text: "Hola" }],
  ["edit", savesPerAccountHour, { reportId: "nope", version: 0, kind: "idea", message: "Hola", shots: [] }],
  ["editComment", savesPerAccountHour, { commentId: "nope", text: "Hola" }],
  ["deleteComment", savesPerAccountHour, { commentId: "nope" }],
])("RNF-30: %s: %i an hour of each account, then 429", async (action, perHour, body) => {
  const { bruno, carla } = await twoPeople();
  for (let n = 0; n < perHour; n += 1) expect((await bruno.post(action, body)).status).toBe(404);
  expect(await codeOf(await bruno.post(action, body))).toEqual([429, "too_many_attempts"]);
  expect((await carla.post(action, body)).status).toBe(404);
});
