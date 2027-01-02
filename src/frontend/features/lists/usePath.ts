// CU-04: what PathContext holds.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { PathContext, type PathStore } from "./PathContext";

export const usePath = (): PathStore => useStore(PathContext);
