// A kind of anomaly as the host declares it (ADR-0052 §1, §7): returned as it is, so openAnomaly knows the shape of
// its data.
import type { GenericSchema } from "valibot";
import type { AnomalyKindDeclaration } from "./types";

export const declareKind = <S extends GenericSchema>(
  declaration: AnomalyKindDeclaration<S>,
): AnomalyKindDeclaration<S> => declaration;
