// RF-PR-02, CU-02: the markups Administración offers (pcts0 to pcts4), in percent, from readParams' ten-thousandths.
import type { ParamId } from "@shared/admin/types";

export const markupsOf = (params: Record<ParamId, number>): number[] =>
  [params.pcts0, params.pcts1, params.pcts2, params.pcts3, params.pcts4].map((value) => value / 10_000);
