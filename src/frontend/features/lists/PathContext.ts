// CU-04 RF-LP-21
// The sheet on its way on screen, for every piece of its screen (read it with usePath).
import { createContext } from "preact";
import type { Path } from "./createPath";
import type { PathActions } from "./pathActions";

export type PathStore = Path & PathActions;

export const PathContext = createContext<PathStore | null>(null);
