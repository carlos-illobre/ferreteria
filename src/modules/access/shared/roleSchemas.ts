// What a screen sends to save a role (RF-US-16, RF-US-26, ADR-0047 §2): a name up to 40 letters, a description up
// to 200 and the permissions. A new role has no id and version 0; a change sends the version it was opened with.
import * as v from "valibot";

export const roleNameMax = 40;
export const roleDescriptionMax = 200;

const idText = v.pipe(v.string(), v.maxLength(100));

// S4 UI-3: the marks that turn the direction of what follows (U+200E, U+200F, U+202A–U+202E, U+2066–U+2069) and the
// ones that do not show (zero width, U+200B–U+200D, U+2060, U+FEFF): a role's name never needs them, and with them one
// role could look like another, or turn a phrase around it.
const nameMarks = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;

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

// Deleting a role names the version it was seen at and how many people the screen said lose it (RF-US-25, RF-US-27).
export const roleDeletionSchema = v.object({
  id: idText,
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
  people: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000))),
});

export type RoleDeletion = v.InferOutput<typeof roleDeletionSchema>;
