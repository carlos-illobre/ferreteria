// A section with tabs opens on its first tab; a tab with tabs of its own, on the first of them.
interface Entry {
  id: string;
  tabs?: Entry[];
}

export const firstScreenOf = ({ id, tabs }: Entry): string => (tabs?.[0] ? firstScreenOf(tabs[0]) : id);
