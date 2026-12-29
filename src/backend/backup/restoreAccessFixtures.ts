// Tests only: who may do what in a copy, and what changes after it is made (ADR-0048 §12, RF-US-25; S7 SRV-2, SRV-4),
// with invented people.
import type { CopyBench } from "./copyFixtures";
import { runCopy } from "./runCopy";

export const removedAt = "2026-12-21T06:00:00.000Z";
export const created_at = "2026-12-16T15:00:00.000Z";

export const addPerson = async (
  bench: CopyBench,
  id: string,
  removed_at: string | null = null,
): Promise<void> => {
  const name = `Usuario de prueba ${id.toUpperCase()}`;
  await bench.db
    .insertInto("authorized_user")
    .values({ id, email: `usuario-${id}@ejemplo.com`, name, created_at, removed_at })
    .execute();
};

// In the copy: B holds «Copias» (Copias de seguridad); C holds nothing; both chose their colours a shortcut and not to sell without internet; E was removed before it.
export const copyWithPeople = async (bench: CopyBench): Promise<void> => {
  const role = {
    id: "rol-copias",
    name: "Copias",
    name_key: "copias",
    description: "",
    version: 1,
    created_at,
  };
  await bench.db.insertInto("role").values(role).execute();
  await bench.db
    .insertInto("role_permission")
    .values({ role_id: role.id, permission: "backups.manage" })
    .execute();
  await addPerson(bench, "b");
  await addPerson(bench, "c");
  await addPerson(bench, "e", created_at);
  await bench.db.insertInto("user_role").values({ user_id: "b", role_id: role.id }).execute();
  const look = {
    is_motion_on: 1 as const,
    palette: "steel" as const,
    color_mode: null,
    updated_at: created_at,
  };
  await bench.db
    .insertInto("user_preference")
    .values(["b", "c"].map((user_id) => ({ user_id, ...look })))
    .execute();
  const shortcut = { action: "sell.charge", keys: "Alt+K", updated_at: created_at };
  await bench.db
    .insertInto("user_shortcut")
    .values(["b", "c"].map((user_id) => ({ user_id, ...shortcut })))
    .execute();
  await bench.db
    .insertInto("user_offline")
    .values(["b", "c"].map((user_id) => ({ user_id, is_on_computer: 0 as const, updated_at: created_at })))
    .execute();
  bench.setNow("2026-12-21T05:00:00.000Z");
  await runCopy(bench.context, "manual");
};

// After the copy: B is removed (and loses its roles), C gets «Copias», and «Copias» changes its permissions.
export const changeAfterCopy = async (bench: CopyBench): Promise<void> => {
  await bench.db
    .updateTable("authorized_user")
    .set({ removed_at: removedAt })
    .where("id", "=", "b")
    .execute();
  await bench.db.deleteFrom("user_role").where("user_id", "=", "b").execute();
  await bench.db.insertInto("user_role").values({ user_id: "c", role_id: "rol-copias" }).execute();
  await bench.db.deleteFrom("role_permission").where("role_id", "=", "rol-copias").execute();
  await bench.db
    .insertInto("role_permission")
    .values(["secrets.manage", "permiso.viejo"].map((permission) => ({ role_id: "rol-copias", permission })))
    .execute();
};
