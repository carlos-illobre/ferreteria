// The catalogue of permissions from every feature's declarations (ADR-0047 §1): its groups, in the order they
// first appear, and the closure of needs, computed once. It throws when something does not close (an unknown id
// in needs, a repeated id, a cycle, an exclusive permission with needs or needed by another), so a host that
// builds it at start does not start.
import type { PermissionCatalog, PermissionDeclaration, PermissionGroup, PermissionId } from "./types";

type Declarations = ReadonlyMap<PermissionId, PermissionDeclaration>;

const byId = (declarations: readonly PermissionDeclaration[]): Declarations => {
  const map = new Map<PermissionId, PermissionDeclaration>();
  for (const declaration of declarations) {
    if (map.has(declaration.id)) throw new Error(`Permission ${declaration.id} is declared twice.`);
    map.set(declaration.id, declaration);
  }
  return map;
};

const checkNeed = (id: PermissionId, need: PermissionId, map: Declarations): void => {
  const needed = map.get(need);
  if (needed === undefined) throw new Error(`Permission ${id} needs unknown ${need}.`);
  if (needed.exclusive) throw new Error(`Permission ${id} needs exclusive ${need}.`);
};

const checkNeeds = ({ id, needs, exclusive }: PermissionDeclaration, map: Declarations): void => {
  if (exclusive && needs.length > 0) throw new Error(`Exclusive permission ${id} cannot need others.`);
  for (const need of needs) checkNeed(id, need, map);
};

// Depth-first: path holds the ids being expanded, so meeting one again is a cycle.
const closureOf = (id: PermissionId, map: Declarations, path: readonly PermissionId[]): PermissionId[] => {
  if (path.includes(id)) throw new Error(`Permissions ${[...path, id].join(" → ")} form a cycle.`);
  // checkNeeds already made every needed id known.
  const { needs } = map.get(id) as PermissionDeclaration;
  return [...new Set(needs.flatMap((need) => [need, ...closureOf(need, map, [...path, id])]))];
};

const groupsOf = (declarations: readonly PermissionDeclaration[]): PermissionGroup[] => {
  const groups = new Map<string, PermissionId[]>();
  for (const { group, id } of declarations) groups.set(group, [...(groups.get(group) ?? []), id]);
  return [...groups].map(([name, ids]) => ({ name, ids }));
};

type Mark = "exclusive" | "confirm" | "guarded" | "provenGiving";

const markedOf = (declarations: readonly PermissionDeclaration[], mark: Mark): ReadonlySet<PermissionId> =>
  new Set(declarations.filter((declaration) => declaration[mark]).map(({ id }) => id));

export const buildCatalog = (declarations: readonly PermissionDeclaration[]): PermissionCatalog => {
  const map = byId(declarations);
  for (const declaration of declarations) checkNeeds(declaration, map);
  return {
    permissions: declarations,
    groups: groupsOf(declarations),
    closure: new Map(declarations.map(({ id }) => [id, closureOf(id, map, [])])),
    exclusive: markedOf(declarations, "exclusive"),
    confirm: markedOf(declarations, "confirm"),
    guarded: markedOf(declarations, "guarded"),
    provenGiving: markedOf(declarations, "provenGiving"),
  };
};
