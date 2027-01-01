// CU-10 RF-VE-05 RF-VE-12
import type { JSX } from "preact";
import { Fill, useViewport } from "@modules/ui-kit/client/ui/index";
import { DayControl } from "./DayControl";
import { PaperButton } from "./PaperButton";

// The header: the day, which rules the whole screen, next to the title and, on the computer, the main button at its end: neither
// moves with the filters nor the day.
export const SalesHeadActions = (): JSX.Element => (
  <>
    <Fill name="head-more">
      <DayControl />
    </Fill>
    {!useViewport().isPhone.value && (
      <Fill name="head-actions">
        <PaperButton />
      </Fill>
    )}
  </>
);
