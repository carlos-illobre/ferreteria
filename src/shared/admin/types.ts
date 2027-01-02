// The parameters of Administración and who may sign in (CU-02, RF-CF-02..04, RF-US-01).
import type { InferOutput } from "valibot";
import type { PermissionId } from "@modules/access/shared/types";
import type { PermissionNotice } from "../notices/types";
import type { ExampleGroup } from "../reading/types";
import type { RoleChoice } from "../roles/types";
import type { ShopHours } from "../shopHours/shopHours";
import type { paramCatalog } from "./paramCatalog";
import type { AdminPublicId } from "./publicSettings";
import type {
  addCategorySchema,
  removeCategorySchema,
  saveParamsSchema,
  savePublicDataSchema,
  userEmailSchema,
} from "./schemas";

// One value with its unit; its initial value is the one the app comes with.
export interface ParamCell {
  id: ParamId;
  name: string;
  desc?: string;
  // «%», «$», «US$», «días», «m»…
  unit?: string;
  initial: number;
  // The smallest valid value; without it, negatives are valid too (a discount).
  min?: number;
  // The largest valid value, when there is one (the earlier versions kept of a diagram, up to 50).
  max?: number;
  // The most decimals it takes (a rate is kept in hundredths of a percent).
  decimals?: number;
}

// A value alone, a set of values under one name, or a list of names (the fixed cost categories).
export type ParamBlock =
  | { type: "value"; cell: ParamCell }
  | { type: "rows"; id: string; name: string; desc: string; cells: ParamCell[] }
  | { type: "tags"; id: string; name: string; desc: string };

// The parameters of one module (Precios, Ventas…).
export interface ParamGroup {
  id: string;
  name: string;
  // Under its name, in one line.
  desc: string;
  // What changes them: «Parámetros del negocio» or «Parámetros del sistema» (permisos.md).
  permission: PermissionId;
  blocks: ParamBlock[];
}

export interface AuthorizedUser {
  // RF-US-38: what «Qué puede hacer» asks by; only for whoever holds «Ver qué puede hacer cada persona».
  id?: string;
  email: string;
  // «Hoy, 09:02», «Nunca entró».
  lastSeen: string;
  // The one signed in: nobody can take their own access away (RF-US-11).
  isYou?: boolean;
  // RF-US-18: the ids of the person's roles, when the server sends them (CU-19).
  roles?: string[];
  // RF-US-20: it has a fixed role or manages people or roles: only a SuperAdministrador takes its access away.
  isGuarded?: boolean;
}

// The id of a parameter of the catalogue (RF-CF-04).
export type ParamId = keyof typeof paramCatalog;

// A value per parameter, in its own unit.
export type ParamValues = Record<ParamId, number>;

// GET /api/admin/admin: what Administración shows; the groups themselves are in paramGroups.ts.
export interface AdminData {
  // The values in use, in each parameter's unit: the changed ones and the catalogue's initial values. Left out for
  // whoever may not change them (ADR-0047 §3), one by one: Parámetros then has nothing of them.
  values?: Partial<ParamValues>;
  // RF-CF-04: the shop's hours, Monday first; left out with the values.
  shopHours?: ShopHours;
  // RF-RE-03: the categories of fixed costs, in their order; left out with the values.
  categories?: string[];
  // RF-CF-16 ADR-0049 §4: «Datos públicos», "" when not loaded; left out with the values.
  publicData?: PublicData;
  users: AuthorizedUser[];
  // RF-US-18: the roles that can be given, the fixed ones first, when the server sends them (CU-19).
  roles?: RoleChoice[];
  // RF-GE-10 ADR-0052 §2: the photos for the AI test by kind of document, with params.edit while there are any.
  aiExamples?: ExampleGroup[];
  // ADR-0047 §9: the notices by permission this person sees (RF-US-21); left out when there is none.
  notices?: PermissionNotice[];
}

// GET /api/admin/admin as the server builds it: only the parts the person may see (ADR-0047 §3); someone who may
// see everything gets the whole AdminData.
export type AdminParts = Partial<AdminData>;

// RF-CF-16: the public settings as they are in use, each "" when not loaded.
export type PublicData = Record<AdminPublicId, string>;

export type SaveParams = InferOutput<typeof saveParamsSchema>;
export type SavePublicData = InferOutput<typeof savePublicDataSchema>;
export type UserEmail = InferOutput<typeof userEmailSchema>;
export type AddCategory = InferOutput<typeof addCategorySchema>;
export type RemoveCategory = InferOutput<typeof removeCategorySchema>;
