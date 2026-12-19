// The contract of roles (CU-19, RF-US-18, RF-US-28; ADR-0028 §3): what the client sends, checked by the server.
// A role itself is sent with the access module's roleDraftSchema and roleDeletionSchema.
import * as v from "valibot";
import { userEmailSchema } from "../admin/schemas";
import { idSchema } from "../bounds/idSchema";

// RF-US-18, RF-US-27: one role of one person, given or taken on its own.
export const userRoleSchema = v.object({ ...userEmailSchema.entries, roleId: idSchema });

// RF-US-28: the permission that is missing; none asks who can give a role at all (RF-US-23).
export const grantAskSchema = v.object({ permission: v.optional(idSchema) });

// A role, as the access module checks it (RF-US-16, RF-US-26, RF-US-27): here too, so every body is walked.
export { roleDeletionSchema, roleDraftSchema } from "@modules/access/shared/roleSchemas";
