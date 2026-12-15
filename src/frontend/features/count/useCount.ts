import { useStore } from "@lib/store/useStore";
import { CountContext, type CountStore } from "./CountContext";

export const useCount = (): CountStore => useStore(CountContext);
