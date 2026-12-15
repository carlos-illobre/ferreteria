import { useContext } from "preact/hooks";
import { CountContext, type CountState } from "./CountContext";

export const useCount = (): CountState => useContext(CountContext) as CountState;
