import { useContext } from "preact/hooks";
import { ListsContext, type ListsStore } from "./ListsContext";

export const useLists = (): ListsStore => useContext(ListsContext) as ListsStore;
