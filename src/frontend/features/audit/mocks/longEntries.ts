// Invented entries of Actividad for /audit?audit=long (S4 UI-2, UI-3, UI-4): a category whose name is one word of 60
// letters, a role whose name carries a mark that would turn the phrase around, and two actions not done, one with its
// reason and one whose code the screen has no words for, and a person given a role, with their email (S4 UI-12). They go
// on top of the usual ones.
import type { ActivityEntry } from "@shared/audit/types";
import { mockEntries } from "./activityEntries";

// The first usual entry (it was done: it has no refusal); each of these says its own.
const base = mockEntries[0] as ActivityEntry;
const long = "Mantenimientodelsistemadeclimatizacionyventilaciondellocalprincipal".slice(0, 60);
const turned = "Ventas\u202Etxt.nimdA";

const like = (spec: Partial<ActivityEntry> & Pick<ActivityEntry, "id" | "type" | "when">): ActivityEntry => ({
  ...base,
  day: "Hoy",
  outcome: "done",
  outcomeCode: null,
  changes: [],
  summary: [],
  targets: [],
  shown: [],
  ...spec,
});

const target = (kind: string, kindName: string, name: string) => ({
  targets: [{ kind, id: `${kind}-1`, name }],
  shown: [{ kind, id: `${kind}-1`, kindName, nameThen: name, nameNow: name }],
});

export const longEntries: ActivityEntry[] = [
  like({
    id: "l1",
    type: "admin.categoryAdded",
    when: "10:04",
    ...target("costCategory", "Categoría", long),
  }),
  like({ id: "l2", type: "admin.roleGiven", when: "10:03", ...target("role", "Rol", turned) }),
  like({
    ...{ id: "l3", type: "admin.userRemoved", when: "10:02", outcome: "rejected", outcomeCode: "own_email" },
    refusal: "Era su propio acceso: nadie se lo saca a sí mismo.",
  }),
  like({ id: "l4", type: "roles.saved", when: "10:01", outcome: "rejected", outcomeCode: "made_up_code" }),
  // S4 UI-12: a person with a name, and their email in small under it.
  like({
    id: "l5",
    type: "admin.roleGiven",
    when: "10:00",
    targets: [
      { kind: "role", id: "mostrador", name: "Mostrador" },
      { kind: "person", id: "u2", name: "Usuario 2" },
    ],
    shown: [
      { kind: "role", id: "mostrador", kindName: "Rol", nameThen: "Mostrador", nameNow: "Mostrador" },
      {
        kind: "person",
        id: "u2",
        kindName: "Persona",
        nameThen: "Usuario 2",
        nameNow: "Usuario 2",
        email: "usuario2@ejemplo.com",
      },
    ],
  }),
];
