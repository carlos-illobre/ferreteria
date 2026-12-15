import type { ComponentType } from "preact";
import { BoardSample, BoardViewsSample } from "./boardSamples";
import {
  ChipGroupSample,
  FindRowSample,
  HeadActionsSample,
  SearchSmSample,
  StatGroupSample,
  SupplierSelectSample,
  ThemeSolidSample,
} from "./controlSamples";
import {
  DecisionSample,
  FieldRowSample,
  MoneyInputSample,
  ReasonOtherSample,
  ReasonPickerSample,
} from "./formControlSamples";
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
  "head-actions": HeadActionsSample,
  "chip-group": ChipGroupSample,
  "stat-group": StatGroupSample,
  "search-sm": SearchSmSample,
  "find-row": FindRowSample,
  "supplier-select": SupplierSelectSample,
  "theme-solid": ThemeSolidSample,
  "reason-picker": ReasonPickerSample,
  "reason-other": ReasonOtherSample,
  "money-input": MoneyInputSample,
  decision: DecisionSample,
  "field-row": FieldRowSample,
};
