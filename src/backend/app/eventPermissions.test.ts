// The events and the permissions (ADR-0047 §4, RF-US-24): an event that asks for a permission reaches a user only
// if they hold it when it goes, read then; «permissionsChanged» reaches the open screens of each person a change
// reached and nobody else's.
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "./events";
import { storedFailures } from "./failuresFixtures";
import { addSession, eventText, openChannel } from "./eventsFixtures";
import { holdOnly } from "./permissionFixtures";
import { testApp } from "./testApp";
import { tellPermissionsChanged } from "./tellPermissionsChanged";

const presence = eventText("presence", { isPhoneConnected: false, isComputerConnected: true });
const tellPresence = (userId: string): Promise<void> =>
  events.send(userId, "presence", { isPhoneConnected: false, isComputerConnected: true });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("events and permissions", () => {
  it("ADR-0047 §4, RF-US-24: «el catálogo cambió» stops reaching whoever lost the catalogue, while the channel is open", async () => {
    const test = await testApp();
    const computer = await openChannel(test);
    expect(await computer.next()).toBe(presence);
    await events.sendAll("catalogChanged", { version: 7 });
    expect(await computer.next()).toBe(eventText("catalogChanged", { version: 7 }));
    await holdOnly(test, ["feedback.manage"]);
    await events.sendAll("catalogChanged", { version: 8 });
    await tellPresence(test.userId);
    expect(await computer.next()).toBe(presence);
    await computer.close();
  });

  it("ADR-0047 §4: the delivery note's photo reaches only whoever may use Recepción", async () => {
    const test = await testApp();
    const computer = await openChannel(test);
    expect(await computer.next()).toBe(presence);
    await events.send(test.userId, "phonePhoto", { id: "ask", purpose: "deliveryNote", photo: "UklGRg==" });
    expect(await computer.next()).toBe(
      eventText("phonePhoto", { id: "ask", purpose: "deliveryNote", photo: "UklGRg==" }),
    );
    await holdOnly(test, ["sell.charge"]);
    await events.send(test.userId, "phonePhoto", { id: "ask", purpose: "deliveryNote", photo: "UklGRg==" });
    await tellPresence(test.userId);
    expect(await computer.next()).toBe(presence);
    await computer.close();
  });

  it("RF-GE-19 RF-US-22: each photo reaches only whoever may use the screen it is for", async () => {
    const test = await testApp();
    const computer = await openChannel(test);
    expect(await computer.next()).toBe(presence);
    await holdOnly(test, ["sales.paper"]);
    const others = ["product", "deliveryNote", "invoice", "receipt"] as const;
    for (const purpose of others) {
      await events.send(test.userId, "photoAsk", { id: "ask", purpose, isOpen: true, productName: null });
      await events.send(test.userId, "phonePhoto", { id: "ask", purpose, photo: "UklGRg==" });
    }
    const own = { id: "ask", purpose: "notebook", photo: "UklGRg==" } as const;
    await events.send(test.userId, "phonePhoto", own);
    expect(await computer.next()).toBe(eventText("phonePhoto", own));
    await computer.close();
  });

  it("RF-US-24: «permissionsChanged» reaches every open screen of the people reached, also without roles", async () => {
    const test = await testApp();
    await test.db
      .insertInto("authorized_user")
      .values({ id: "other", email: "other@example.com", created_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    const computer = await openChannel(test);
    const theirs = await openChannel(test, await addSession(test, "computer", "other"));
    expect([await computer.next(), await theirs.next()]).toEqual([presence, presence]);
    await holdOnly(test, []);
    await tellPermissionsChanged([test.userId]);
    expect(await computer.next()).toBe(eventText("permissionsChanged", {}));
    await tellPresence("other");
    expect(await theirs.next()).toBe(presence);
    await Promise.all([computer.close(), theirs.close()]);
  });

  it("ADR-0047 §4: when the permissions cannot be read, the failure is logged, goes to Anomalías (RF-AN-05) and the event does not go", async () => {
    const test = await testApp();
    const computer = await openChannel(test);
    expect(await computer.next()).toBe(presence);
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failure = new Error("database is locked");
    vi.spyOn(test.db, "selectFrom").mockImplementationOnce(() => {
      throw failure;
    });
    await events.sendAll("catalogChanged", { version: 9 });
    expect(logged).toHaveBeenCalledWith(failure);
    expect(await storedFailures(test)).toMatchObject([
      { type: "serverError", data: { where: "canal de eventos", message: "database is locked" } },
    ]);
    await tellPresence(test.userId);
    expect(await computer.next()).toBe(presence);
    await computer.close();
  });
});
