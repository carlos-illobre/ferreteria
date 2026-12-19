// RF-US-22 RF-US-23 RF-US-28: what the «sin permiso» notices say: the roles that have the missing permission and the
// people who can give them, by name (never by email); without anyone to name, whoever runs the system.
const ASK = "Pedíselo a quien maneja el sistema.";

const either = (names: string[]): string =>
  names.length > 1 ? `${names.slice(0, -1).join(", ")} o ${names.at(-1) ?? ""}` : (names[0] ?? "");

export const grantTexts = {
  // «Para ver Reportes hace falta el rol Gerencia.»
  need: (screen: string, roles: string[]): string => {
    if (!roles.length) return `Para ver ${screen} hace falta un permiso que todavía no tiene ningún rol.`;
    if (roles.length === 1) return `Para ver ${screen} hace falta el rol ${roles[0] ?? ""}.`;
    return `Para ver ${screen} hace falta uno de estos roles: ${either(roles)}.`;
  },
  // «Te lo pueden dar: Ana Pérez, Juan Gómez.»
  who: (people: string[]): string => {
    if (!people.length) return ASK;
    return `${people.length > 1 ? "Te lo pueden dar" : "Te lo puede dar"}: ${people.join(", ")}.`;
  },
  // The account without roles: who can give it one.
  noRoles: (people: string[]): string => {
    if (!people.length) return "Pedile un rol a quien maneja el sistema.";
    return `${people.length > 1 ? "Te pueden dar un rol" : "Te puede dar un rol"}: ${people.join(", ")}.`;
  },
};
