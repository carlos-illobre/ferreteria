import { useStore } from "@lib/store/useStore";
import { ListsContext, type ListsStore } from "./ListsContext";

export const useLists = (): ListsStore => useStore(ListsContext);
