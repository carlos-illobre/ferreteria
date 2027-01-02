// CU-02 RF-CF-04: the sections of Parámetros that the search leaves, only those this person may change: the business's, the
// shop's hours, the system's and «Datos públicos»; and what is in another tab.
import { Fragment, type JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import type { ParamGroup } from "@shared/admin/types";
import { otherPlaces } from "../otherPlaces";
import type { ParamFolds } from "../paramFolds";
import { foundBlocks, isPublicDataFound, isShopHoursFound } from "../paramSearch";
import { paramGroupsHere } from "../shownParamGroups";
import { useAdmin } from "../useAdmin";
import { OtherPlaces } from "./OtherPlaces";
import type { ParamFoldProps } from "./ParamFold";
import { ParamSection } from "./ParamSection";
import { NothingFound } from "./ParamsFind";
import { PublicDataBlock } from "./PublicDataBlock";
import { ShopHoursSection } from "./ShopHoursSection";

type Fold = Pick<ParamFoldProps, "isOpen" | "onToggle">;

interface Section {
  id: string;
  draw: (fold: Fold) => JSX.Element;
}

const ofGroup = (group: ParamGroup, query: string): Section[] => {
  const blocks = foundBlocks(group, query);
  if (!blocks.length || !canDo(group.permission)) return [];
  return [{ id: group.id, draw: (fold) => <ParamSection group={group} blocks={blocks} {...fold} /> }];
};

const useSections = (query: string): Section[] => {
  const { hasPublic, hasHours } = useAdmin();
  const ofPermission = (permission: string): Section[] =>
    paramGroupsHere
      .filter((group) => group.permission === permission)
      .flatMap((group) => ofGroup(group, query));
  const hours = { id: "hours", draw: (fold: Fold) => <ShopHoursSection {...fold} /> };
  const publicData = { id: "public", draw: (fold: Fold) => <PublicDataBlock {...fold} /> };
  const isHours = [hasHours, canDo("params.business"), isShopHoursFound(query)].every(Boolean);
  const isPublic = hasPublic && isPublicDataFound(query);
  return [
    ...ofPermission("params.business"),
    ...(isHours ? [hours] : []),
    ...ofPermission("params.edit"),
    ...(isPublic ? [publicData] : []),
  ];
};

export const ParamSections = ({ folds }: { folds: ParamFolds }): JSX.Element => {
  const query = folds.query.value;
  const sections = useSections(query);
  const places = otherPlaces(query);
  if (!sections.length && !places.length) return <NothingFound query={query} onSearch={folds.search} />;
  return (
    <Fragment key={String(Boolean(query.trim()))}>
      {sections.map(({ id, draw }) => (
        <Fragment key={id}>
          {draw({ isOpen: folds.isOpen(id), onToggle: (isOpen) => folds.toggle(id, isOpen) })}
        </Fragment>
      ))}
      <OtherPlaces places={places} />
    </Fragment>
  );
};
