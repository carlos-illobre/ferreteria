// RF-RS-09 RF-RS-60: said where «Antigüedad desde» is answered, of whoever worked there before with the same CUIL.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { SettingView } from "@modules/payslip/shared/payrollViews";

export const earlierText = ({
  earlier = [],
}: {
  earlier?: SettingView["earlier"] | undefined;
}): string | null => {
  if (!earlier.length) return null;
  const stays = earlier.map(({ startedOn, leftOn }) =>
    leftOn === null
      ? `desde el ${dayMonthYear(startedOn)}`
      : `del ${dayMonthYear(startedOn)} al ${dayMonthYear(leftOn)}`,
  );
  return `Ya trabajó acá, con el mismo CUIL: ${stays.join(" y ")}. Escribí desde qué fecha se cuenta la antigüedad.`;
};
