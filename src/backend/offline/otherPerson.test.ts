// RF-SC-24 RF-SC-25 RF-SC-36 (ADR-0060 §5): what another person left on a computer, for whoever signs in there.
import { expect, it } from "vitest";
import { offlineDevice } from "@backend/app/offlineDeviceFixtures";
import { seededApp } from "@backend/app/seededApp";
import { signInOther } from "./otherPersonFixtures";

const undone = { kind: "undone", data: null };
const setUp = async (options?: { hasRoles: boolean }) => {
  const app = await seededApp();
  const device = await offlineDevice(app);
  const removeOwner = () =>
    app.db
      .updateTable("authorized_user")
      .set({ removed_at: "2026-12-16T15:00:00.000Z" })
      .where("id", "=", app.userId)
      .execute();
  return { device, removeOwner, other: await signInOther(app, options) };
};

it("RF-SC-25: with «Resolver anomalías del negocio», that its account was taken away; before, that it waits for it", async () => {
  const { device, removeOwner, other } = await setUp();
  const entry = device.seal(undone);
  expect(await device.send(entry, other)).toEqual({ result: "notNow", reason: "otherChecked" });
  await removeOwner();
  expect(await device.send(entry, other)).toEqual({ result: "notNow", reason: "closedAccount" });
});

it("RF-SC-36: with «Resolver anomalías del negocio», that it is damaged", async () => {
  const { device, other } = await setUp();
  const damaged = { ...device.seal(undone), sealed: "A".repeat(40) };
  expect(await device.send(damaged, other)).toEqual({ result: "unreadable" });
});

it("RF-SC-24: without it, only that it is another person's", async () => {
  const { device, removeOwner, other } = await setUp({ hasRoles: false });
  await removeOwner();
  expect(await device.send(device.seal(undone), other)).toEqual({ result: "notNow", reason: "otherAccount" });
});
