// RF-CF-33: the steps of «Recuperar una copia» in the screen, against the mock backend.
import { expect, it, vi } from "vitest";
import { createRecover } from "./createRecover";
import { recoverMockCopies } from "./mocks/recoverMockData";

vi.mock("./api", async () => ({ ...(await import("./mocks/api")) }));
vi.mock("@lib/dev/mockDelay", () => ({ mockDelay: async () => undefined }));

it("RF-CF-33: the copies are asked for, one is prepared, and only with the word it is recovered", async () => {
  const recover = createRecover();
  await recover.refresh();
  expect([recover.copies.value, recover.state.value.stage]).toEqual([null, "idle"]);
  await recover.look();
  expect(recover.copies.value).toEqual(recoverMockCopies);
  await recover.prepare(recoverMockCopies[3] as (typeof recoverMockCopies)[0]);
  await vi.waitFor(async () => {
    await recover.refresh();
    expect(recover.state.value.stage).toBe("ready");
  });
  expect(recover.state.value.plan?.when).toBe("Martes, 17:15");
  recover.word.value = "recupera";
  expect(recover.hasWord.value).toBe(false);
  recover.word.value = " recuperar ";
  expect(recover.hasWord.value).toBe(true);
  await recover.confirm();
  expect([recover.state.value.stage, recover.isBusy.value]).toEqual(["recovering", false]);
  await recover.leave();
  expect([recover.state.value.stage, recover.word.value]).toEqual(["idle", ""]);
});

it("RF-CF-33: without an answer the screen stays as it was", async () => {
  const api = await import("./api");
  vi.spyOn(api, "getRecoverState").mockRejectedValueOnce(new Error("sin red"));
  const recover = createRecover();
  await recover.refresh();
  expect(recover.state.value.stage).toBe("idle");
});

it("RF-CF-33: a database of before is deleted once it is confirmed", async () => {
  const recover = createRecover();
  await recover.refresh();
  const [first, second] = recover.state.value.befores;
  recover.asking.value = first ?? null;
  await recover.remove();
  expect([recover.asking.value, recover.state.value.befores]).toEqual([null, [second]]);
});
