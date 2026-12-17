// An ISO day («2026-12-14») as a Valibot schema (ADR-0028 §3), for the days a document photo says.
import * as v from "valibot";

export const isoDaySchema = v.pipe(v.string(), v.isoDate());
