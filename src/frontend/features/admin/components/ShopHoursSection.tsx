// CU-02 RF-CF-04 ADR-0048 §6: «Horario del local», a section of Parámetros: folded, when the shop opens; open, its days.
import type { JSX } from "preact";
import { shopHoursText } from "@shared/shopHours/shopHoursText";
import { shopHoursDesc, shopHoursName } from "../paramLooks";
import type { PieceState } from "../paramSummary";
import { useAdmin } from "../useAdmin";
import { ParamFold, type ParamFoldProps } from "./ParamFold";
import { ShopHoursBlock } from "./ShopHoursBlock";

const capitalized = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export const ShopHoursSection = (fold: Pick<ParamFoldProps, "isOpen" | "onToggle">): JSX.Element => {
  const { typedHours, changedDays, invalidDays } = useAdmin();
  const invalid = invalidDays.value.length;
  const changed = changedDays.value.filter((day) => !invalidDays.value.includes(day)).length;
  const valid: PieceState = changed ? "changed" : "same";
  const value = capitalized(shopHoursText(typedHours.value));
  return (
    <ParamFold
      {...fold}
      id="hours"
      name={shopHoursName}
      desc={shopHoursDesc}
      pieces={[{ id: "hours", label: "", value, state: invalid ? "invalid" : valid }]}
      changed={changed}
      invalid={invalid}
    >
      <ShopHoursBlock />
    </ParamFold>
  );
};
