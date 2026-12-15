import type { ComponentType } from "preact";
import { BoardSample, BoardViewsSample } from "./boardSamples";
import {
  CheckSample,
  ChipSample,
  DangerSample,
  ErrorSample,
  GoRowSample,
  InputSample,
  PillSample,
  SkeletonSample,
  TileSample,
  TilesSample,
} from "./formSamples";
import {
  LayoutSample,
  MeterRowsSample,
  MiniStatSample,
  SideCardSample,
  TableEmptySample,
} from "./layoutSamples";
import { ListSample } from "./listSamples";
import {
  BarsSample,
  CountSample,
  DisclosureSample,
  FactsSample,
  GroupHeadSample,
  HeroSample,
  MeterSample,
  OriginSample,
  StatPillsSample,
  StatsSample,
} from "./summarySamples";
import { TableSample } from "./tableSamples";

// Each sample of the dev gallery, by the name used in ?g=.
export const gallerySamples: Record<string, ComponentType> = {
  stats: StatsSample,
  "stat-pills": StatPillsSample,
  count: CountSample,
  hero: HeroSample,
  meter: MeterSample,
  bars: BarsSample,
  "group-head": GroupHeadSample,
  disclosure: DisclosureSample,
  facts: FactsSample,
  origin: OriginSample,
  table: TableSample,
  list: ListSample,
  "go-row": GoRowSample,
  tile: TileSample,
  tiles: TilesSample,
  check: CheckSample,
  error: ErrorSample,
  chip: ChipSample,
  input: InputSample,
  pill: PillSample,
  danger: DangerSample,
  skeleton: SkeletonSample,
  board: BoardSample,
  "board-views": BoardViewsSample,
  "side-card": SideCardSample,
  "meter-rows": MeterRowsSample,
  "mini-stat": MiniStatSample,
  "table-empty": TableEmptySample,
  layout: LayoutSample,
};
