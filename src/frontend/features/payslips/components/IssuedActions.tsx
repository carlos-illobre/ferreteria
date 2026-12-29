// CU-26 RF-RS-31 RF-RS-41 RF-RS-44 RF-RS-49: what can be done with an issued receipt: print it, download it, mark its paper signed, void it
// and, voided, make another.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { handFile } from "@lib/file/handFile";
import { printPages } from "@lib/pdf/printPages";
import { useNavigate } from "@lib/router/useNavigate";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { Button, Notice, showToast, useViewport } from "@modules/ui-kit/client/ui/index";
import { makeReceipts, markSigned } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { receiptFileName } from "../receiptFileName";
import { savePayroll } from "../savePayroll";
import { DecisionButton } from "./DecisionButton";
import { SignDialog } from "./SignDialog";
import type { ReceiptPdf } from "./useReceiptPdf";
import { VoidDialog } from "./VoidDialog";
import styles from "../Payslips.module.css";

interface OpenProps {
  open: OpenReceipt;
}

const PaperActions = ({ open, pdf }: OpenProps & { pdf: ReceiptPdf | undefined }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const download = (): void => {
    if (!pdf) return;
    handFile(pdf.file, receiptFileName(open.receipt.value));
    if (!isPhone) showToast({ text: "Quedó en Descargas de esta compu", isOk: true });
  };
  return (
    <div class={styles.pair}>
      <Button
        size="lg"
        icon="receipt-text"
        isDisabled={!pdf?.pages}
        onClick={() => void printPages(pdf?.pages ?? [])}
      >
        Imprimir
      </Button>
      <Button size="lg" icon="download" isDisabled={!pdf} onClick={download}>
        Descargar
      </Button>
    </div>
  );
};

const Unsigned = ({ open }: OpenProps): JSX.Element => {
  const [isAsking, setAsking] = useState(false);
  const mark = canDo("payroll.manage") && (
    <DecisionButton open={open} size="sm" onClick={() => setAsking(true)}>
      Marcar firmado
    </DecisionButton>
  );
  return (
    <>
      <Notice tone="urgent" icon="pen-line" action={mark}>
        Falta la firma
      </Notice>
      {isAsking && <SignDialog open={open} onClose={() => setAsking(false)} />}
    </>
  );
};

const Signed = ({ open, on }: OpenProps & { on: string }): JSX.Element => {
  const words = { failed: "No se pudo sacar la marca", saved: "Se sacó la marca" };
  const take = (): void => void open.decide((ref, key) => markSigned({ ...ref, signedOn: null }, key), words);
  const undo = canDo("payroll.manage") && (
    <DecisionButton open={open} size="sm" onClick={take}>
      Sacar la marca
    </DecisionButton>
  );
  return (
    <Notice tone="success" icon="circle-check" action={undo}>
      {`Firmado el ${dayMonthYear(on)}`}
    </Notice>
  );
};

const VoidAction = ({ open }: OpenProps): JSX.Element | null => {
  const [isAsking, setAsking] = useState(false);
  if (!canDo("payroll.issue")) return null;
  return (
    <>
      <DecisionButton open={open} variant="danger" icon="ban" isBlock onClick={() => setAsking(true)}>
        Anular
      </DecisionButton>
      {isAsking && <VoidDialog open={open} onClose={() => setAsking(false)} />}
    </>
  );
};

// RF-RS-31: it says which it takes the place of and goes by the accountant again.
const Another = ({ open }: OpenProps): JSX.Element | null => {
  const navigate = useNavigate();
  const { month, employeeId, canMakeAnother } = open.receipt.value;
  if (!canMakeAnother || !canDo("payroll.manage")) return null;
  const make = (): void => {
    let made: string | undefined;
    const save = async (key: string): Promise<void> => {
      [made] = (await makeReceipts({ month, employeeId }, key)).ids;
    };
    void savePayroll(save, {
      ...{ failed: "No se pudo hacer otro recibo", saved: null },
      // Somebody else may have made it: it is in the list.
      reload: () => navigate(made === undefined ? "/payslips" : `/payslip/${made}`),
    });
  };
  return (
    <Button {...{ variant: "primary", size: "lg", icon: "plus", isBlock: true }} onClick={make}>
      Hacer otro
    </Button>
  );
};

const StateActions = ({ open }: OpenProps): JSX.Element => {
  const { signedOn, status } = open.receipt.value;
  if (status === "voided") return <Another open={open} />;
  return (
    <>
      {signedOn === null ? <Unsigned open={open} /> : <Signed open={open} on={signedOn} />}
      <VoidAction open={open} />
    </>
  );
};

export const IssuedActions = (props: OpenProps & { pdf: ReceiptPdf | undefined }): JSX.Element => (
  <>
    <PaperActions {...props} />
    <StateActions open={props.open} />
  </>
);
