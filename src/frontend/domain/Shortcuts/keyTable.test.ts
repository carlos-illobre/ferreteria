// RF-TE-20, RF-TE-21, RF-TE-24, RF-TE-25, RF-TE-28, RF-TE-38 (ADR-0058 §8): the factory keys follow the rules of the
// shortcuts. Z4 checks that each id has its button.
import { parse } from "valibot";
import { describe, expect, it } from "vitest";
import { whyNotAllowed } from "@modules/shortcuts/shared/allowed";
import { choicesSchema } from "@modules/shortcuts/shared/choicesSchema";
import { resolveKeymap } from "@modules/shortcuts/shared/keymap";
import { appPlace } from "@modules/shortcuts/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { keyTable } from "./keyTable";

const actions = keyTable.flatMap((place) => place.actions);
const factory = Object.fromEntries(actions.map(({ id, keys }) => [id, keys]));
const screens = keyTable.filter(({ id }) => id !== appPlace);
// The screens there are, by the file of each route.
const routes = Object.keys(import.meta.glob("../../app/routes/*.ts")).map((file) =>
  file.replace(/^.*\/|\.ts$/g, ""),
);

describe("keyTable", () => {
  it("RF-TE-38: every place is the whole app or a screen that exists, once", () => {
    const ids = screens.map(({ id }) => id);
    expect(ids.filter((id) => !routes.includes(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(keyTable[0]?.id).toBe(appPlace);
  });

  it("ADR-0058 §3: every id is «place.action», once, and the server accepts it", () => {
    const strays = keyTable.flatMap(({ id, actions: own }) =>
      own.filter((action) => !action.id.startsWith(`${id}.`)),
    );
    expect(strays).toEqual([]);
    // It also refuses a repeated one, and more than fit.
    expect(
      parse(
        choicesSchema,
        actions.map(({ id, keys }) => ({ action: id, keys })),
      ),
    ).toHaveLength(actions.length);
  });

  it("RF-TE-20: every key is allowed; on a screen, a letter", () => {
    const keysOf = (own: { keys: string | null }[]): string[] => own.flatMap(({ keys }) => keys ?? []);
    expect(keysOf(actions).filter((keys) => whyNotAllowed(keys) !== null)).toEqual([]);
    const onScreens = keysOf(screens.flatMap((place) => place.actions));
    expect(onScreens.filter((keys) => !/^Alt\+\p{Lu}$/u.test(keys))).toEqual([]);
  });

  it("RF-TE-25: no key clashes with another", () => {
    expect(resolveKeymap(keyTable, [])).toEqual(factory);
  });

  it.each(screens.map((place) => [place.name, place] as const))(
    "RF-TE-21: «%s» has up to eight letters",
    (_, place) => {
      expect(place.actions.filter(({ keys }) => keys !== null).length).toBeLessThanOrEqual(8);
    },
  );

  it.each([
    ["find", "Alt+B"],
    ["scan", "Alt+S"],
  ])("RF-TE-21: «%s» has the same letter on every screen: %s", (what, letter) => {
    const same = actions.filter(({ id }) => id.endsWith(`.${what}`));
    expect(same.length).toBeGreaterThan(3);
    expect(same.filter(({ keys }) => keys !== letter)).toEqual([]);
  });

  it("RF-TE-24: what has neither undo nor confirmation only takes the cursor to its button", () => {
    expect(actions.filter(({ isToButton }) => isToButton).map(({ id }) => id)).toEqual([
      "app.signOut",
      "admin.discard",
      "admin.discardBackup",
      "shop-hours.discard",
      "roles.save",
      "roles.discard",
      "processes.seeOutcome",
    ]);
  });

  it("RF-TE-27: what an action needs are permissions that exist", () => {
    const needs = actions.flatMap((action) => action.needs ?? []);
    expect(needs.length).toBeGreaterThan(10);
    expect(needs.filter((need) => !permissionCatalog.permissions.some(({ id }) => id === need))).toEqual([]);
  });

  it("RF-TE-26: every action has a name for the list, its own in its screen", () => {
    for (const { actions: own } of keyTable) {
      const names = own.map(({ name }) => name);
      expect(names).not.toContain("");
      expect(new Set(names).size).toBe(names.length);
    }
  });
});
