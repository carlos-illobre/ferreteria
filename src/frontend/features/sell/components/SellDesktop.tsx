// CU-09
// Lines on the left; on the right, the total and how it is charged, always in sight.
import type { JSX } from "preact";
import { Columns } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { DoneCard } from "./DoneCard";
import { EmptySale } from "./EmptySale";
import { FinderRow } from "./FinderRow";
import { LinesTable } from "./LinesTable";
import { LinesTools } from "./LinesTools";
import { PayCard } from "./PayCard";

export const SellDesktop = (): JSX.Element => {
  const sell = useSell();
  return (
    <Columns
      side={sell.isCharged.value ? <DoneCard /> : <PayCard />}
      sideWidth="clamp(310px, 25vw, 360px)"
      mainRows="auto auto minmax(0, 1fr)"
    >
      <FinderRow />
      <LinesTools />
      {sell.lines.value.length ? <LinesTable /> : <EmptySale />}
    </Columns>
  );
};
