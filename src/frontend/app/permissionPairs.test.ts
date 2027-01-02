// RF-US-22: every permission alone and in pairs against the tabs of Administración: nobody gains or loses a part, and nobody is
// left without a first screen or in a loop.
import { afterEach, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { permissions as adminPermissions } from "@shared/admin/permissions";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { canOpenPlace } from "./canOpenPlace";
import { homeScreen } from "./homeScreen";
import { movedScreen } from "./movedScreen";

vi.mock("./screens", () => ({ screens: [] }));
afterEach(() => (myPermissions.value = null));

const ids = permissionCatalog.permissions.map(({ id }) => id);
const pairs = ids.flatMap((one, at) => ids.slice(at).map((other) => new Set([one, other])));
const inAdmin: string[] = [...adminPermissions.map(({ id }) => id), "backups.view", "audit.manage"];

it("the catalogue was read", () => expect(ids.length).toBeGreaterThan(40));

// RF-EM-07: anyone opens Sugerencias. What is wrong for whoever has only those permissions: nothing, if every part is as it was.
const partsWrong = (has: (id: string) => boolean, name: string): string[] => {
  const people = adminPermissions.some(({ id }) => !id.startsWith("params.") && has(id));
  const expected = [
    has("params.business") || has("params.edit"),
    ...[people, has("backups.view"), has("audit.manage"), has("processes.view"), true],
  ];
  const now = (["admin", "users", "backups", "audit", "processes", "feedback"] as const).map((place) =>
    canOpenPlace(place),
  );
  return JSON.stringify(expected) === JSON.stringify(now) ? [] : [name];
};

// The old address still opens something for whoever it opened for, and where it takes does not move again.
const isOldLost = (wasOpen: boolean): boolean => wasOpen && !canOpenPlace("admin") && !movedScreen("admin");
const isOldLoop = (): boolean => {
  const to = movedScreen("admin")?.slice(1);
  return to !== undefined && (!canOpenPlace(to) || movedScreen(to) !== null);
};
const oldAddressWrong = (wasOpen: boolean, name: string): string[] => [
  ...(isOldLost(wasOpen) ? [`old ${name}`] : []),
  ...(isOldLoop() ? [`loop ${name}`] : []),
];

const homeWrong = (name: string): string[] => {
  const home = homeScreen();
  return home && !canOpenPlace(home) ? [`home ${name}`] : [];
};

it("RF-US-22: each part keeps who could see it, alone and in pairs", () => {
  const wrong = pairs.flatMap((mine) => {
    myPermissions.value = mine as never;
    const has = (id: string): boolean => (mine as Set<string>).has(id);
    const name = [...mine].join("+");
    return [...partsWrong(has, name), ...oldAddressWrong(inAdmin.some(has), name), ...homeWrong(name)];
  });
  expect(wrong).toEqual([]);
});
