// Declares one kind of notice (ADR-0056 §3): returns it as it is, keeping the type of its parameters, so leaving a
// notice of that kind is checked at compile time.
import type * as v from "valibot";
import type { NoticeKindDeclaration } from "./types";

export const declareNoticeKind = <P extends string, S extends v.GenericSchema>(
  declaration: NoticeKindDeclaration<P, S>,
): NoticeKindDeclaration<P, S> => declaration;
