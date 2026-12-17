// Blocking a customer against the real server (CU-14, RF-CC-06; ADR-0027 §2): no more account sales, its history
// and its debt kept; «Deshacer» unblocks it.
import { describe, expect, it } from "vitest";
import { answer, customerIds, customersApp, post } from "./customersFixtures";

describe("blocking a customer (POST /api/customers/block)", () => {
  it("RF-CC-06: blocked today, it keeps what it owes; unblocked, it can buy on account again", async () => {
    const app = await customersApp();
    const blocked = await answer(await post(app, "block", { customerId: customerIds.ruiz, isBlocked: true }));
    expect([blocked.customer.isBlocked, blocked.blockedSince, blocked.customer.debt]).toEqual([
      true,
      "16/12",
      78946,
    ]);
    const unblocked = await answer(
      await post(app, "block", { customerId: customerIds.ruiz, isBlocked: false }),
    );
    expect([unblocked.customer.isBlocked, unblocked.blockedSince]).toEqual([false, null]);
  });

  it("RF-CC-06: blocking one already blocked keeps the day it started", async () => {
    const app = await customersApp();
    const again = await answer(
      await post(app, "block", { customerId: customerIds.neighbour, isBlocked: true }),
    );
    expect(again.blockedSince).toBe("01/12");
  });

  it.each([
    ["no such customer", { customerId: "nadie", isBlocked: true }, 404],
    ["without saying which way", { customerId: customerIds.ruiz }, 400],
  ])("RF-CC-06: %s", async (_, body, status) => {
    expect((await post(await customersApp(), "block", body)).status).toBe(status);
  });
});
