// CU-26 RF-RS-44: «Marcar firmado»: the day the employee signed the paper, which is the proof.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DateField, Field, Notice } from "@modules/ui-kit/client/ui/index";
import { markSigned } from "../api";
import { subtitleOf } from "../subtitleOf";
import type { ReceiptDialogProps } from "./IssueDialog";
import { SaveDialog } from "./SaveDialog";

export const SignDialog = ({ open, onClose }: ReceiptDialogProps): JSX.Element => {
  const receipt = open.receipt.value;
  const { today, issuedOn } = receipt;
  const [signedOn, setSignedOn] = useState(today);
  const sign = (): void =>
    void open.decide((ref, key) => markSigned({ ...ref, signedOn }, key), {
      ...{ failed: "No se pudo marcar firmado", saved: "Quedó firmado" },
    });
  return (
    <SaveDialog
      {...{ title: "Marcar firmado", subtitle: subtitleOf(receipt), icon: "pen-line", onClose }}
      {...{ saveText: "Firmado", saveLook: { icon: "check" }, onSave: sign }}
    >
      <Field label="Lo firmó el" for="signed-on">
        <DateField
          {...{ id: "signed-on", label: "Lo firmó el", value: signedOn, today }}
          {...{ min: String(issuedOn), max: today, onPick: setSignedOn }}
        />
      </Field>
      <Notice isInline icon="archive">
        Guardá el papel firmado 10 años: es la prueba.
      </Notice>
    </SaveDialog>
  );
};
