// RF-US-22 RF-US-24 (ADR-0047 §4–5): what the signed-in person may do, as GET /api/login/account said it last
// (app/session.ts loads it and asks again on «permissionsChanged»). null until it arrives: nothing is hidden on a
// guess; the server refuses what it must anyway.
import { signal } from "@preact/signals";
import type { PermissionId } from "@modules/access/shared/types";

export const myPermissions = signal<ReadonlySet<PermissionId> | null>(null);
