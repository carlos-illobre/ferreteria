// A section with tabs opens on its first tab.
interface Entry {
  id: string;
  tabs?: { id: string }[];
}

export const firstScreenOf = ({ id, tabs }: Entry): string => tabs?.[0]?.id ?? id;
