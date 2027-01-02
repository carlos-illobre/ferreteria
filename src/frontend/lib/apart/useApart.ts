// ADR-0006: a piece that stays out of the first load: fetched once it is asked for, and kept.
import type { ComponentType } from "preact";
import { useEffect, useState } from "preact/hooks";

export const useApart = <Props>(
  load: () => Promise<ComponentType<Props>>,
  isAsked = true,
): ComponentType<Props> | null => {
  const [Piece, setPiece] = useState<ComponentType<Props> | null>(null);
  useEffect(() => {
    if (isAsked && !Piece) void load().then((loaded) => setPiece(() => loaded));
  }, [isAsked]);
  return Piece;
};
