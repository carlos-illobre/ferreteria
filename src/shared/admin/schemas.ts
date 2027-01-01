// The contract of Administración (CU-02, RF-CF-02..04; CU-01, RF-US-01, RF-US-11; ADR-0028 §3): what the client
// sends, checked by the server.
import * as v from "valibot";
import { typedText } from "@modules/request-guard/shared/typedText";
import { textLimits } from "../bounds/textLimits";
import { toE4 } from "../units/toE4";
import { paramCatalog } from "./paramCatalog";
import { isParamInRange } from "./paramValue";
import type { ParamId } from "./types";

const catalog: Record<ParamId, { initial: number; min?: number; max?: number; decimals?: number }> =
  paramCatalog;
const paramIds = Object.keys(catalog) as ParamId[];

// Stored in ten-thousandths of its unit (param.value_e4): it must fit a safe integer there.
const fitsE4 = (value: number): boolean => Number.isSafeInteger(toE4(value));

// RF-CF-02: the parameters changed, by id, in their own unit; each at least its catalogue minimum (CU-02).
export const saveParamsSchema = v.object({
  values: v.pipe(
    v.record(v.picklist(paramIds), v.pipe(v.number(), v.minValue(-1e9), v.maxValue(1e9), v.check(fitsE4))),
    v.check((values) =>
      Object.entries(values).every(([id, value]) => isParamInRange(catalog[id as ParamId], value)),
    ),
  ),
});

// An email as anyone would write it: compared without spaces nor capitals.
export const emailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.maxLength(textLimits.email),
  v.email(),
);

// RF-US-01: a Google account.
export const userEmailSchema = v.object({ email: emailSchema });

// RF-LP-02: a GitHub project, as dueño/nombre (GitHub's own limits for each part). S3 SRV-11: never «.» nor «..»,
// which GitHub does not allow and which would make its API's address leave the repository.
export const issuesRepoSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/(?!\.\.?$)[A-Za-z0-9._-]{1,100}$/, typedText),
);

// ADR-0049 §4: a public setting may also be taken out, left empty.
const orEmpty = <T extends typeof emailSchema | typeof issuesRepoSchema>(rule: T) =>
  v.union([v.pipe(v.string(), v.trim(), v.length(0, typedText)), rule]);

export const contactEmailSchema = orEmpty(emailSchema);
export const issuesRepoOrEmptySchema = orEmpty(issuesRepoSchema);

// RF-CF-16: the public settings of Administración changed, each with its rule; the others stay as they are. Strict:
// the requests' project is only written from Claves de servicios (S3 SRV-2), so sending it here is refused.
export const savePublicDataSchema = v.strictObject({
  contactEmail: v.optional(contactEmailSchema),
});

// RF-RE-03: a category of fixed costs, put back or added at its place in the list.
export const addCategorySchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(textLimits.category)),
  position: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000)),
});

export const removeCategorySchema = v.object({ name: v.pipe(v.string(), v.maxLength(textLimits.category)) });
