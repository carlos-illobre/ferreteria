// Tests only: the permissions of the invented host (accessFixtures.ts): the ones that manage people and roles are guarded, and
// giving the pay asks for a recent proof.
import type { PermissionDeclaration } from "../shared/types";

const declare = (
  id: string,
  marks: Pick<PermissionDeclaration, "exclusive" | "confirm" | "guarded" | "provenGiving"> = {},
  needs: string[] = [],
): PermissionDeclaration => ({
  id,
  group: id.split(".")[0] as string,
  name: id,
  explanation: `Lets you ${id}.`,
  needs,
  ...marks,
});

const guarded = { guarded: true } as const;
const exclusive = { exclusive: true, confirm: true } as const;

export const testDeclarations: PermissionDeclaration[] = [
  declare("notes.view"),
  declare("notes.edit", {}, ["notes.view"]),
  declare("notes.publish", {}, ["notes.edit"]),
  declare("pay.view", { provenGiving: true }),
  declare("people.manage", guarded),
  declare("people.roles", guarded),
  declare("people.rolesSelf", guarded),
  declare("roles.manage", guarded),
  declare("fixed.giveOwner", exclusive),
  declare("fixed.giveBoss", exclusive),
  declare("fixed.editBoss", exclusive),
  declare("fixed.removeAccount", exclusive),
];
