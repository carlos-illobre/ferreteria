// RF-RS-62: whether a datum only comes proposed or is missing.
import type { JSX } from "preact";
import type { SettingState } from "@modules/payslip/shared/settingReader";
import { Pill } from "@modules/ui-kit/client/ui/index";

export const StatePill = ({ state }: { state: SettingState }): JSX.Element => (
  <Pill size="sm" tone={state === "proposed" ? "neutral" : "urgent"}>
    {state === "proposed" ? "Propuesto, sin confirmar" : "Sin completar"}
  </Pill>
);
