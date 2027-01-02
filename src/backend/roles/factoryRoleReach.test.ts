// RF-US-19 RF-US-37 RF-RS-45 (ADR-0064): the permission is the unit. Every read of the server, with each role that comes with
// the installation and with each permission alone: it opens exactly when one of its permissions is held. And the salaries:
// by no other way.
import { describe, expect, it } from "vitest";
import { guardIds } from "@backend/app/access";
import { featureModules } from "@backend/app/featureModules";
import { featureRoutes } from "@backend/app/featureRoutes";
import { openAnomaly } from "@backend/app/openAnomaly";
import { holdOnly } from "@backend/app/permissionFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { withNeeds } from "@modules/access/shared/withNeeds";
import type { PermissionId } from "@modules/access/shared/types";
import {
  administratorPermissions,
  businessRoles,
  superAdministratorPermissions,
} from "@shared/roles/factoryRoles";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

const roles = [
  { name: "Administrador", permissions: administratorPermissions },
  {
    name: "SuperAdministrador",
    permissions: [...superAdministratorPermissions, ...permissionCatalog.exclusive],
  },
  ...businessRoles,
];
// The reads that take nothing in their address: what a screen asks for when it opens.
const reads = featureRoutes(featureModules.routes).filter(
  ({ method, path }) => method === "GET" && !path.includes(":"),
);

const holdsOne = (held: ReadonlySet<PermissionId>, ids: readonly PermissionId[]): boolean =>
  ids.length === 0 || ids.some((id) => held.has(id));

const opened = async (app: TestApp): Promise<string[]> => {
  const answers = await Promise.all(
    reads.map(async ({ path }) => [path, (await app.request(path)).status] as const),
  );
  return answers.flatMap(([path, status]) => (status === 403 ? [] : [path])).sort();
};
const expected = (held: ReadonlySet<PermissionId>): string[] =>
  reads
    .filter(({ first }) => holdsOne(held, guardIds(first) ?? []))
    .map(({ path }) => path)
    .sort();

const hold = async (app: TestApp, permissions: readonly PermissionId[]): Promise<void> => {
  const isSuper = permissions.some((id) => permissionCatalog.exclusive.has(id));
  await holdOnly(app, isSuper ? [] : [...permissions]);
  if (isSuper)
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
};

describe("what each role opens", () => {
  it.each(roles)(
    "RF-US-37: $name reads what its permissions open, and nothing else",
    async ({ permissions }) => {
      const app = await testApp();
      await hold(app, permissions);
      expect(await opened(app)).toEqual(expected(new Set(permissions)));
    },
  );

  it("RF-US-19: each permission alone opens what asks for it, with what it needs, and nothing else", async () => {
    const app = await testApp();
    for (const { id } of permissionCatalog.permissions.filter(({ exclusive }) => !exclusive)) {
      await holdOnly(app, [id]);
      expect([id, await opened(app)]).toEqual([id, expected(withNeeds(permissionCatalog, [id]))]);
    }
  }, 60_000);

  it("RF-US-19: several roles add up: exactly the sum of their permissions", async () => {
    const app = await testApp();
    const [, , , , accountant, hr] = roles as [
      never,
      never,
      never,
      never,
      (typeof roles)[0],
      (typeof roles)[0],
    ];
    const sum = [...new Set([...administratorPermissions, ...accountant.permissions, ...hr.permissions])];
    await hold(app, sum);
    expect(await opened(app)).toEqual(expected(new Set(sum)));
  });
});

describe("the salaries, by any other way", () => {
  const unpaid = roles.filter(({ permissions }) => !permissions.some((id) => id.startsWith("payroll.")));

  it("RF-RS-45: Contador and RRHH come with them; the others, not", () => {
    expect(unpaid.map(({ name }) => name)).toEqual([
      ...["Administrador", "SuperAdministrador", "Encargado", "Gerente"],
    ]);
  });

  it.each(unpaid)(
    "RF-RS-45 RF-AN-04: $name neither counts nor sees the anomaly of a receipt",
    async ({ permissions }) => {
      const app = await testApp();
      await openAnomaly(app.db, {
        ...{ type: "receiptUnissued", key: "receipt", subject: "Diciembre", data: { month: "2026-12" } },
        ...{ userId: null, originId: null, now: new Date("2026-12-16T15:00:00.000Z") },
      } as never);
      await hold(app, permissions);
      const count = await app.request("/api/anomalies/open");
      if (count.status === 200) expect(await count.json()).toEqual({ open: 0 });
      const list = await (await app.request("/api/anomalies/anomalies")).text();
      expect(list).not.toMatch(/sueldo|payroll/i);
      await holdOnly(app, ["payroll.manage"]);
      expect(await (await app.request("/api/anomalies/open")).json()).toEqual({ open: 1 });
    },
  );
});
