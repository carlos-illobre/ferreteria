// Avisos por permiso (ADR-0047 §9): every kind of notice, with the permission whoever sees it must hold, the place
// it shows and its text, built from its plain-text parameters (never an email).
import * as v from "valibot";
import type { PermissionId } from "@modules/access/shared/types";
import type { NoticePlace } from "./types";

interface NoticeKindDeclaration<S extends v.GenericSchema> {
  permission: PermissionId;
  place: NoticePlace;
  params: S;
  text: (params: v.InferOutput<S>) => string;
}

const declare = <S extends v.GenericSchema>(kind: NoticeKindDeclaration<S>): NoticeKindDeclaration<S> => kind;

export const noticeKinds = {
  // RF-US-21: the start gave fixed roles to the owner's account (OWNER_EMAIL). Only the SuperAdministradores see
  // it: fixed.giveSuperAdmin is exclusive, so only that role holds it.
  ownerRoles: declare({
    permission: "fixed.giveSuperAdmin",
    place: "users",
    // The names of the roles given, «SuperAdministrador y Administrador».
    params: v.object({ roles: v.pipe(v.string(), v.maxLength(100)), hasSignedIn: v.boolean() }),
    text: ({ roles, hasSignedIn }) =>
      `Al arrancar, el sistema le dio ${roles} a la cuenta del dueño` +
      `${hasSignedIn ? "" : ", que todavía no entró nunca"}. Si no lo esperabas, revisá esta lista.`,
  }),
};
