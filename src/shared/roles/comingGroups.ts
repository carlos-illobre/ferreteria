// The screens whose permissions exist and are not offered yet, because their section is not on the menu: Recibos de sueldo, until its
// last screen (docs/plan/construccion.md, RS11). app/menu.test.ts checks that they are exactly those.
export const comingGroups: ReadonlySet<string> = new Set(["Recibos de sueldo"]);
