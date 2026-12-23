// CU-04: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { ListsContext, type ListsStore } from "./ListsContext";

export const useLists = (): ListsStore => useStore(ListsContext);
