// CU-19 RF-US-38: what «Qué puede hacer» says of a person, and of oneself, as «vos».
import type { PermissionDeclaration } from "@modules/access/shared/types";
import type { UserAccess } from "@shared/userAccess/types";

export interface AccessWords {
  title: string;
  roles: string;
  changeRoles: string;
  can: string;
  cannot: string;
  // Under «No puede», why.
  lacking: string;
  nothing: string;
  everything: string;
  // Before the roles that give it: one, or several.
  gives: string;
  give: string;
}

const other: AccessWords = {
  title: "Qué puede hacer",
  roles: "Sus roles",
  changeRoles: "Cambiar sus roles",
  can: "Puede",
  cannot: "No puede",
  lacking: "Ningún rol suyo se lo da.",
  nothing: "Solo lo que puede cualquiera que entra, como su configuración y mandar una sugerencia.",
  everything: "Nada: puede hacer todo.",
  gives: "Se lo da",
  give: "Se lo dan",
};

const you: AccessWords = {
  title: "Qué podés hacer",
  roles: "Tus roles",
  changeRoles: "Cambiar tus roles",
  can: "Podés",
  cannot: "No podés",
  lacking: "Ningún rol tuyo te lo da.",
  nothing: "Solo lo que puede cualquiera que entra, como tu configuración y mandar una sugerencia.",
  everything: "Nada: podés hacer todo.",
  gives: "Te lo da",
  give: "Te lo dan",
};

export const accessWords = (isYou: boolean | undefined): AccessWords => (isYou ? you : other);

const joined = new Intl.ListFormat("es", { type: "conjunction" });

// «Puede · Se lo dan Encargado y Mostrador».
export const givenText = (
  words: AccessWords,
  { roles, can }: UserAccess,
  { id }: PermissionDeclaration,
): string => {
  const gives = (roleId: string): boolean => can.some((one) => one.id === id && one.roleIds.includes(roleId));
  const names = roles.filter((role) => gives(role.id)).map(({ name }) => name);
  return `${words.can} · ${names.length > 1 ? words.give : words.gives} ${joined.format(names)}`;
};
