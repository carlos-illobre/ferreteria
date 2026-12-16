// The parameters of Administración and who may sign in (CU-02, RF-CF-02..04, RF-US-01).
import type { paramCatalog } from "./paramCatalog";

// One value with its unit; its initial value is the one the app comes with.
export interface ParamCell {
  id: string;
  name: string;
  desc?: string;
  // «%», «$», «US$», «días», «m»…
  unit?: string;
  initial: number;
  // The smallest valid value; without it, negatives are valid too (a discount).
  min?: number;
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
  blocks: ParamBlock[];
}

export interface AuthorizedUser {
  email: string;
  // «Hoy, 09:02», «Nunca entró».
  lastSeen: string;
  // The one signed in: nobody can take their own access away (RF-US-11).
  isYou?: boolean;
}

// The id of a parameter of the catalogue (RF-CF-04).
export type ParamId = keyof typeof paramCatalog;
