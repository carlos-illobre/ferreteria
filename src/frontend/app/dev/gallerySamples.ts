import type { ComponentType } from "preact";
import { BoardSample, BoardViewsSample } from "./boardSamples";
import { CameraBlockedSample, PhotoBlockedSample, ScanBlockedSample } from "./cameraBlockedSamples";
import {
  ChipGroupSample,
  FindRowSample,
  HeadActionsSample,
  SearchSmSample,
  StatGroupSample,
  SupplierSelectSample,
  ThemeSolidSample,
} from "./controlSamples";
import { FinderPrepLiveSample, FinderPrepSample, FinderPrepStoppedSample } from "./finderPrepSamples";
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
import {
  LayoutSample,
  MeterRowsSample,
  MiniStatSample,
  SideCardSample,
  TableEmptySample,
} from "./layoutSamples";
import { ListSample } from "./listSamples";
import { NewPricesSample } from "./newPricesSample";
import {
  EmptyCardSample,
  HeadMainSample,
  PopBackwardsSample,
  ScrollFitSample,
  StackOptionsSample,
  TableCellRefSample,
} from "./optionSamples";
import { ReadProblemSample, ReceiptUploadSample } from "./readSamples";
import { BannerSample, FailureToastSample, FrameStatesSample, LoadFailedSample } from "./stateSamples";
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
  "camera-blocked": CameraBlockedSample,
  "scan-blocked": ScanBlockedSample,
  "photo-blocked": PhotoBlockedSample,
  hero: HeroSample,
  meter: MeterSample,
  banner: BannerSample,
  bars: BarsSample,
  "group-head": GroupHeadSample,
  disclosure: DisclosureSample,
  facts: FactsSample,
  "failure-toast": FailureToastSample,
  "frame-states": FrameStatesSample,
  origin: OriginSample,
  table: TableSample,
  list: ListSample,
  "load-failed": LoadFailedSample,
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
  "head-actions": HeadActionsSample,
  "chip-group": ChipGroupSample,
  "stat-group": StatGroupSample,
  "search-sm": SearchSmSample,
  "find-row": FindRowSample,
  "finder-prep": FinderPrepSample,
  "finder-prep-stopped": FinderPrepStoppedSample,
  "finder-prep-live": FinderPrepLiveSample,
  "supplier-select": SupplierSelectSample,
  "theme-solid": ThemeSolidSample,
  "reason-picker": ReasonPickerSample,
  "reason-other": ReasonOtherSample,
  "money-input": MoneyInputSample,
  "new-prices": NewPricesSample,
  decision: DecisionSample,
  "field-row": FieldRowSample,
  "stack-options": StackOptionsSample,
  "pop-backwards": PopBackwardsSample,
  "scroll-fit": ScrollFitSample,
  "empty-card": EmptyCardSample,
  "table-cell-ref": TableCellRefSample,
  "head-main": HeadMainSample,
  "read-problem": ReadProblemSample,
  "receipt-upload": ReceiptUploadSample,
};
