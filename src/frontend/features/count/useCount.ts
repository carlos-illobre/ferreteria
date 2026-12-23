// CU-11: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { CountContext, type CountStore } from "./CountContext";

export const useCount = (): CountStore => useStore(CountContext);
