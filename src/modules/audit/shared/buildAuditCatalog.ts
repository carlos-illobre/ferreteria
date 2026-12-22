// The catalogue of types of action from every feature's declarations (ADR-0050 §1.1, RF-AU-20): by id, built once
// at start. It throws on a repeated id or icon, so a host that builds it at start does not start.
import type { AuditCatalog, AuditTypeDeclaration } from "./types";

export const buildAuditCatalog = (declarations: readonly AuditTypeDeclaration[]): AuditCatalog => {
  const catalog = new Map<string, AuditTypeDeclaration>();
  const icons = new Map<string, string>();
  for (const declaration of declarations) {
    const { id, icon } = declaration;
    if (catalog.has(id)) throw new Error(`Audit type ${id} is declared twice.`);
    const other = icons.get(icon);
    if (other !== undefined) throw new Error(`Audit types ${other} and ${id} share the icon ${icon}.`);
    catalog.set(id, declaration);
    icons.set(icon, id);
  }
  return catalog;
};
