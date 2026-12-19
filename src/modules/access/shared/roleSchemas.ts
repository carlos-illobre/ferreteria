// What a screen sends to save a role (RF-US-16, RF-US-26, ADR-0047 §2): a name up to 40 letters, a description up
// to 200 and the permissions. A new role has no id and version 0; a change sends the version it was opened with.
import * as v from "valibot";

export const roleNameMax = 40;
export const roleDescriptionMax = 200;

const idText = v.pipe(v.string(), v.maxLength(100));

export const roleDraftSchema = v.object({
  id: v.nullable(idText),
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
  name: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(roleNameMax)),
  description: v.pipe(v.string(), v.trim(), v.maxLength(roleDescriptionMax)),
  permissions: v.pipe(v.array(idText), v.maxLength(500)),
});

export type RoleDraft = v.InferOutput<typeof roleDraftSchema>;

// Deleting a role names the version it was seen at (RF-US-27).
export const roleDeletionSchema = v.object({
  id: idText,
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
});

export type RoleDeletion = v.InferOutput<typeof roleDeletionSchema>;
