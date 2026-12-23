// The types of action of Administración (RF-AU-05, RF-AU-12, ADR-0050 §1.1): the parameters, the shop's hours, «Datos públicos», the
// categories of fixed costs, who may sign in and the roles of each person (with whom and which role, by name).
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";

const person = (entry: AuditEntrySummary): string => targetName(entry, "person", "una persona");
const role = (entry: AuditEntrySummary): string => targetName(entry, "role", "un rol");
const category = (entry: AuditEntrySummary): string => targetName(entry, "costCategory", "una categoría");

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "admin.paramsSaved",
    text: () => "Cambió los parámetros",
    group: "Administración",
    icon: "settings-2",
    tone: "plain",
  },
  {
    id: "admin.shopHoursSaved",
    text: () => "Cambió el horario del local",
    group: "Administración",
    icon: "calendar-clock",
    tone: "plain",
  },
  {
    id: "admin.publicDataSaved",
    text: () => "Cambió los datos públicos",
    group: "Administración",
    icon: "globe",
    tone: "plain",
  },
  {
    id: "admin.categoryAdded",
    text: (entry) => `Agregó la categoría de costos fijos ${category(entry)}`,
    group: "Administración",
    icon: "tag",
    tone: "plain",
  },
  {
    id: "admin.categoryRemoved",
    text: (entry) => `Sacó la categoría de costos fijos ${category(entry)}`,
    group: "Administración",
    icon: "eraser",
    tone: "destructive",
  },
  {
    id: "admin.userAdded",
    text: (entry) => `Dejó entrar a ${person(entry)}`,
    group: "Personas",
    icon: "user-plus",
    tone: "plain",
  },
  {
    id: "admin.userRemoved",
    text: (entry) => `Le sacó el acceso a ${person(entry)}`,
    group: "Personas",
    icon: "user-x",
    tone: "destructive",
  },
  {
    id: "admin.roleGiven",
    text: (entry) => `Le dio el rol ${role(entry)} a ${person(entry)}`,
    group: "Personas",
    icon: "key-round",
    tone: "plain",
  },
  {
    id: "admin.roleTaken",
    text: (entry) => `Le sacó el rol ${role(entry)} a ${person(entry)}`,
    group: "Personas",
    icon: "key-square",
    tone: "destructive",
  },
];
