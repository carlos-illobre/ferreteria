// Whether something is an entry the server would take: by its shape and size (sealedEntrySchema).
import * as v from "valibot";
import { sealedEntrySchema } from "./sealedEntrySchema";
import type { SealedEntry } from "./types";

export const isSealedEntry = (value: unknown): value is SealedEntry => v.is(sealedEntrySchema, value);
