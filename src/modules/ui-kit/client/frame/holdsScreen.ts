// Whether a section of the menu is a screen, or holds it as a tab.
interface Entry {
  id: string;
  tabs?: { id: string }[];
}

export const holdsScreen = ({ id, tabs }: Entry, screenId: string): boolean =>
  id === screenId || Boolean(tabs?.some((tab) => tab.id === screenId));
