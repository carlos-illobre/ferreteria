// Types of every table, written by hand (ADR-0022 §6): one file per owner in tables/; a test checks they
// match the database the migrations leave.
import type { AppTables } from "./tables/app";

export type Database = AppTables;
