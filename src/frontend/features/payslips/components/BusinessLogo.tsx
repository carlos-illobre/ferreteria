// RF-RS-07: the logo of the receipt: any image, drawn again by the device as a small PNG.
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { smallPng } from "@lib/image/smallPng";
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import { Button, showToast, useFilePick } from "@modules/ui-kit/client/ui/index";
import { logoUrlOf, saveLogo } from "../api";
import { savePayroll } from "../savePayroll";
import styles from "../Payslips.module.css";

interface ButtonsProps {
  hasLogo: boolean;
  onPick: () => void;
  onRemove: () => void;
}

const Buttons = ({ hasLogo, onPick, onRemove }: ButtonsProps): JSX.Element => (
  <div class={styles.actions}>
    <Button size="sm" icon="image-plus" onClick={onPick}>
      {hasLogo ? "Cambiar el logo" : "Subir un logo"}
    </Button>
    {hasLogo && (
      <Button size="sm" variant="plain" icon="trash-2" onClick={onRemove}>
        Sacarlo
      </Button>
    )}
  </div>
);

export interface BusinessLogoProps {
  business: StoredBusiness;
  reload: () => void;
}

export const BusinessLogo = ({ business, reload }: BusinessLogoProps): JSX.Element => {
  const { id, version: seen, hasLogo } = business;
  const save = (logo: string | null): Promise<void> =>
    savePayroll((key) => saveLogo({ id, seen, logo }, key), {
      ...{
        failed: "No se pudo guardar el logo",
        saved: logo ? "Se guardó el logo" : "Se sacó el logo",
        reload,
      },
    });
  const pick = (file: File): void =>
    void smallPng(file).then(save, () => showToast({ text: "Esa imagen no se puede usar. Probá con otra." }));
  const { open, input } = useFilePick({ accept: "image/*", onFile: pick });
  return (
    <div class={styles.bar}>
      {hasLogo && <img class={styles.logo} src={logoUrlOf(id, seen)} alt="Logo del comercio" />}
      {canDo("payroll.manage") && (
        <Buttons hasLogo={hasLogo} onPick={open} onRemove={() => void save(null)} />
      )}
      {input}
    </div>
  );
};
