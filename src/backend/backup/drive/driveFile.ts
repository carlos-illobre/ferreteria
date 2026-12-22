// A file of the copies' folder as Drive v3 describes it (ADR-0048 §4, §9.3 and §9.4): its size and checksums, to
// check an upload, and its appProperties (the copy's sha256), to rebuild backup_run from Drive after a restore.
import * as v from "valibot";

const text = v.pipe(v.string(), v.maxLength(1000));

// Drive writes the size as a string of digits.
export const driveFileSchema = v.object({
  id: text,
  name: text,
  size: v.pipe(v.string(), v.regex(/^\d{1,15}$/), v.transform(Number)),
  md5Checksum: text,
  // Drive reports it (the probe saw it, §13), but does not promise it.
  sha256Checksum: v.optional(text),
  appProperties: v.optional(v.record(text, text), {}),
});

export type DriveFile = v.InferOutput<typeof driveFileSchema>;

export const driveFileFields = "id,name,size,md5Checksum,sha256Checksum,appProperties";

export const driveListSchema = v.object({
  files: v.array(driveFileSchema),
  nextPageToken: v.optional(text),
});
