// RF-US-29 RF-RS-45 (ADR-0064): giving somebody the salaries, by a role that has any of its permissions or by adding one to a role somebody has,
// asks the server for the fingerprint just before; taking them away does not.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { addPerson } from "@backend/app/roleFixtures";
import type { TestApp } from "@backend/app/testApp";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { withNeeds } from "@modules/access/shared/withNeeds";
import { give, holdersOf, holding, ME, remove, save, storeRole, take } from "./roleAsks";

const ASKS = [403, "confirm_needed"];
const OK = [200, undefined];
const salaries = permissionCatalog.permissions.map(({ id }) => id).filter((id) => id.startsWith("payroll."));
const change = { id: "rol", version: 1, name: "rol" };

const administrator = async (permissions: string[]): Promise<TestApp> => {
  const app = await holding(["admin"]);
  await storeRole(app, "rol", permissions);
  return app;
};

it("RF-RS-45: they are all the ones of the salaries", () => {
  // And the copies' (RF-CF-30).
  const others = [...permissionCatalog.provenGiving].filter((id) => !salaries.includes(id));
  expect(others.every((id) => id.startsWith("backups."))).toBe(true);
  expect(salaries.every((id) => permissionCatalog.provenGiving.has(id))).toBe(true);
  expect(salaries).toHaveLength(3);
});

describe.each(salaries)("%s", (permission) => {
  const withIt = [...withNeeds(permissionCatalog, [permission])];

  it("RF-US-29: giving a role with it, to others and to oneself, asks; taking it does not", async () => {
    const app = await administrator(withIt);
    const other = await addPerson(app, { id: "other" });
    for (const email of [other, ME]) expect(await give(app, email, "rol")).toEqual(ASKS);
    expect(await holdersOf(app, "rol")).toEqual([]);
    await confirmedNow(app);
    for (const email of [other, ME]) expect(await give(app, email, "rol")).toEqual(OK);
    await confirmedNow(app, "2026-12-16T14:00:00.000Z");
    // Given already: nothing changes, nothing is asked.
    expect(await give(app, other, "rol")).toEqual(OK);
    for (const email of [other, ME]) expect(await take(app, email, "rol")).toEqual(OK);
  });

  it("RF-US-29: adding it to a role somebody has asks; to one nobody has, taking it out and deleting do not", async () => {
    const app = await administrator(["sell.charge"]);
    expect(await save(app, { ...change, permissions: withIt })).toEqual(OK);
    expect(await save(app, { ...change, version: 2, permissions: ["sell.charge"] })).toEqual(OK);
    await addPerson(app, { id: "other", roles: ["rol"] });
    const adding = { ...change, version: 3, permissions: withIt };
    expect(await save(app, adding)).toEqual(ASKS);
    await confirmedNow(app);
    expect(await save(app, adding)).toEqual(OK);
    await confirmedNow(app, "2026-12-16T14:00:00.000Z");
    // It had it: renaming it gives nobody anything.
    expect(await save(app, { ...change, version: 4, name: "Otro", permissions: withIt })).toEqual(OK);
    expect(await save(app, { ...change, version: 5 })).toEqual(OK);
    expect(await remove(app, "rol", 6)).toEqual(OK);
  });
});

it("RF-US-29: given while it is being added: whoever ends with it was given it by who confirmed", async () => {
  const app = await administrator(["sell.charge"]);
  const other = await addPerson(app, { id: "other" });
  const [added, given] = await Promise.all([
    save(app, { ...change, permissions: ["payroll.review"] }),
    give(app, other, "rol"),
  ]);
  // One of the two found the other done, and asked.
  expect([added, given]).toContainEqual(ASKS);
  expect([added, given]).toContainEqual(OK);
});
