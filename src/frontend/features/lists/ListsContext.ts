// CU-04
// The lists in force and the import going on, for every piece of Planillas (read it with useLists).
import { createContext } from "preact";
import type { ListsActions } from "./listsActions";
import type { Lists } from "./createLists";

export type ListsStore = Lists & ListsActions;

export const ListsContext = createContext<ListsStore | null>(null);
