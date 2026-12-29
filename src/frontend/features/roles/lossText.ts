// RF-US-36: what the window that takes a role away says the person loses, in one sentence; oneself, as «vos».
const SHOWN = 8;

const listed = (names: string[]): string => {
  const rest = names.length - SHOWN;
  if (rest > 1) return `${names.slice(0, SHOWN).join(", ")} y ${rest} más`;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names.slice(-1).join("")}` : names.join("");
};

const words = {
  you: { same: "Vas", loses: "Perdés", whom: "te" },
  other: { same: "Va", loses: "Pierde", whom: "le" },
};

export const lossText = (lost: string[], isYou: boolean): string => {
  const { same, loses, whom } = isYou ? words.you : words.other;
  if (!lost.length) return `${same} a poder hacer lo mismo que ahora.`;
  const which = lost.length === 1 ? "este permiso" : "estos permisos";
  return `${loses} ${which}, que ningún otro rol ${whom} da: ${listed(lost)}.`;
};
