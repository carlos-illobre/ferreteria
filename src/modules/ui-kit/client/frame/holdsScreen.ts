// Whether an entry of the menu is a screen, or holds it as a tab or as a tab of a tab.
interface Entry {
  id: string;
  tabs?: Entry[];
}

export const holdsScreen = ({ id, tabs }: Entry, screenId: string): boolean =>
  id === screenId || Boolean(tabs?.some((tab) => holdsScreen(tab, screenId)));
