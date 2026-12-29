// Avisos por permiso of Roles (ADR-0047 §9, ADR-0056 §2): the kinds of notice this area leaves, joined with the
// other areas' in @shared/notices/noticeKinds. Their parameters are plain text, never an email.
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";

export const roleNoticeKinds = {
  // RF-US-21: the start gave fixed roles to the owner's account (OWNER_EMAIL). Only the SuperAdministradores see
  // it: fixed.giveSuperAdmin is exclusive, so only that role holds it.
  ownerRoles: declareNoticeKind({
    permission: "fixed.giveSuperAdmin",
    place: "users" satisfies NoticePlace,
    // The names of the roles given, «SuperAdministrador y Administrador».
    params: v.object({ roles: v.pipe(v.string(), v.maxLength(100)), hasSignedIn: v.boolean() }),
    text: ({ roles, hasSignedIn }) =>
      `Al arrancar, el sistema le dio ${roles} a la cuenta que se eligió al instalar Ferrebress` +
      `${hasSignedIn ? "" : ", que todavía no entró nunca"}. Si no lo esperabas, revisá esta lista.`,
  }),
};
