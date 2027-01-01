// CU-10 RF-VE-05
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, FormButton, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { PaperCheck } from "../paperCheck";
import { waitForPage } from "../paperStage";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PaperDialog.module.css";

export interface PaperFootProps {
  check: PaperCheck;
  // The notebook page: what is on the sheet is not all yet.
  isReading: boolean;
  onSave: () => void;
  onClose: () => void;
}

const NOTHING_NOTED = "Primero anotá una venta o sacale una foto al cuaderno.";

// The main button once a sale is noted; with nothing to save it is off, says why, and the photo is the main one (RF-GE-14).
const Save = ({ check, isReading, onSave }: Omit<PaperFootProps, "onClose">): JSX.Element => {
  if (isReading || check.count === 0)
    return (
      <Button variant="soft" offWhy={isReading ? waitForPage() : NOTHING_NOTED}>
        Guardar la venta
      </Button>
    );
  return (
    <FormButton variant="primary" onSave={onSave}>
      {check.count > 1 ? `Guardar las ${countText(check.count, "venta")}` : "Guardar la venta"}
    </FormButton>
  );
};

// How many sales and how much, and saving them.
export const PaperFoot = ({ onClose, ...save }: PaperFootProps): JSX.Element => (
  <OverlayFoot back={{ onClick: onClose }}>
    <span class={styles.tot}>
      <span class={text.quiet}>{countText(save.check.count, "venta")}</span>
      <b class={text.num}>{formatMoney(save.check.total)}</b>
    </span>
    <Save {...save} />
  </OverlayFoot>
);
