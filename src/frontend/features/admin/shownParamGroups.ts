// RF-SC-11: Administración shows the hours without internet once the function is there: no published build has it until its
// security audit (S13).
import { paramGroups } from "@shared/admin/paramGroups";
import type { ParamBlock, ParamGroup } from "@shared/admin/types";

const isOffline = (block: ParamBlock): boolean => block.type === "value" && block.cell.id === "offlineHours";

export const shownParamGroups = (isBuilt: boolean): ParamGroup[] =>
  isBuilt
    ? paramGroups
    : paramGroups.map((group) => ({ ...group, blocks: group.blocks.filter((block) => !isOffline(block)) }));

export const paramGroupsHere = shownParamGroups(import.meta.env.VITE_OFFLINE === "1");
