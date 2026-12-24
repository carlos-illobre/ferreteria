// What fails on the event channel goes to Anomalías and never takes the server down (RF-AN-05, ADR-0030 §1, ADR-0052
// §4): a keep-alive that cannot check the session. An event whose permissions cannot be read: eventPermissions.test.ts.
import { afterEach, expect, it, vi } from "vitest";
import { eventText, openChannel } from "./eventsFixtures";
import { storedFailures } from "./failuresFixtures";
import { testApp } from "./testApp";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("RF-AN-05: a keep-alive that cannot check the session goes to Anomalías and the channel stays open", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const test = await testApp();
  const computer = await openChannel(test);
  expect(await computer.next()).toBe(
    eventText("presence", { isPhoneConnected: false, isComputerConnected: true }),
  );
  vi.spyOn(test.db, "selectFrom").mockImplementationOnce(() => {
    throw new Error("database is locked");
  });
  vi.advanceTimersByTime(50_000);
  await vi.waitFor(async () =>
    expect(await storedFailures(test)).toMatchObject([
      { type: "serverError", data: { where: "canal de eventos", message: "database is locked" } },
    ]),
  );
  expect(logged).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(50_000);
  expect(await computer.next()).toBe(": keep-alive\n\n");
  await computer.close();
});
