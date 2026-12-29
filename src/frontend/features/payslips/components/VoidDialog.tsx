// CU-26 RF-RS-31 RF-RS-46: «Anular»: why, and what happens to it. Whoever voids it confirms who they are.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import * as v from "valibot";
import { reasonSchema } from "@modules/payslip/shared/receiptSchemas";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { voidReceipt } from "../api";
import { subtitleOf } from "../subtitleOf";
import type { ReceiptDialogProps } from "./IssueDialog";
import { SaveDialog } from "./SaveDialog";
import { WarnMailed } from "./WarnMailed";
import { TextField } from "./TextField";

export const VoidDialog = ({ open, onClose }: ReceiptDialogProps): JSX.Element => {
  const [typed, setTyped] = useState("");
  const reason = typed.trim();
  const annul = (): void =>
    void open.decide((ref, key) => voidReceipt({ ...ref, reason }, key), {
      ...{ failed: "No se pudo anular el recibo", saved: "Recibo anulado" },
    });
  return (
    <SaveDialog
      {...{ title: "Anular el recibo", subtitle: subtitleOf(open.receipt.value), icon: "ban", onClose }}
      {...{ saveText: "Anular", saveLook: { variant: "dangerStrong", icon: "ban" } }}
      onSave={v.is(reasonSchema, reason) ? annul : null}
    >
      <TextField
        {...{ id: "void-reason", label: "Por qué", value: typed, maxLength: 200, onInput: setTyped }}
      />
      <Notice isInline icon="archive">
        Queda en el historial como anulado y su número no se vuelve a usar. Después podés hacer otro.
      </Notice>
      <WarnMailed mail={open.receipt.value.mail} />
      <Notice isInline icon="fingerprint">
        Se confirma con la huella.
      </Notice>
    </SaveDialog>
  );
};
