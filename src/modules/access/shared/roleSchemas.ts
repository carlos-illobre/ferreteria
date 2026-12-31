// What a screen sends to save a role (RF-US-16, RF-US-26, ADR-0047 §2): a name up to 40 letters, a description up
// to 200 and the permissions. A new role has no id and version 0; a change sends the version it was opened with.
import * as v from "valibot";

export const roleNameMax = 40;
export const roleDescriptionMax = 200;

const idText = v.pipe(v.string(), v.maxLength(100));

// S4 UI-3: the marks that turn the direction of what follows and every one that does not show (the zero width ones, the soft
// hyphen, the fillers of other scripts): a role's name never needs them, and with them one role could look like another, or
// turn a phrase around it.
const nameMarks = /\p{Default_Ignorable_Code_Point}/gu;

export const withoutNameMarks = (name: string): string => name.replace(nameMarks, "");

export const roleDraftSchema = v.object({
  id: v.nullable(idText),
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(),
    v.maxLength(roleNameMax),
    v.check((name) => withoutNameMarks(name) === name),
  ),
  description: v.pipe(v.string(), v.trim(), v.maxLength(roleDescriptionMax)),
  permissions: v.pipe(v.array(idText), v.maxLength(500)),
});

export type RoleDraft = v.InferOutput<typeof roleDraftSchema>;

// Deleting a role names the version it was seen at and who the screen said loses it (RF-US-25, RF-US-27): how many, and which
// ones as the host names them (the host turns them into user ids); null: that screen does not show who, only how many.
export const roleDeletionSchema = v.object({
  id: idText,
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
  people: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
  holders: v.nullable(v.pipe(v.array(v.pipe(v.string(), v.maxLength(320))), v.maxLength(2000))),
});

export type RoleDeletion = v.InferOutput<typeof roleDeletionSchema>;
