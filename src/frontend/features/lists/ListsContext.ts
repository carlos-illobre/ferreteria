import { createContext } from "preact";
import type { ListsActions } from "./listsActions";
import type { Lists } from "./createLists";

export type ListsStore = Lists & ListsActions;

// The lists in force and the import going on, for every piece of Planillas (read it with useLists).
export const ListsContext = createContext<ListsStore | null>(null);
