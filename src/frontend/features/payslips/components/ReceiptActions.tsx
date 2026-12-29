// CU-26 RF-RS-03 RF-RS-25 RF-RS-28 RF-RS-51: the one strong thing to do with a receipt in the state it is in, and the way back.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { approveReceipt, backToDraft, deleteDraft, sendToReview } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { receiptStops } from "../receiptStops";
import { savePayroll } from "../savePayroll";
import { DecisionButton } from "./DecisionButton";
import { IssueDialog } from "./IssueDialog";
import styles from "../Payslips.module.css";

interface ActionsProps {
  open: OpenReceipt;
}

const SendAction = ({ open }: ActionsProps): JSX.Element => (
  <DecisionButton
    {...{ open, variant: "primary", size: "lg", icon: "send", isBlock: true }}
    onClick={() =>
      void open.decide(sendToReview, { failed: "No se pudo pasar a revisar", saved: "Pasó a revisar" })
    }
  >
    Pasar a revisar
  </DecisionButton>
);

const ApproveAction = ({ open }: ActionsProps): JSX.Element => (
  <div class={styles.actions}>
    <DecisionButton
      {...{ open, variant: "primary", size: "lg", icon: "badge-check", isBlock: true }}
      isDisabled={receiptStops(open.receipt.value).length > 0}
      onClick={() =>
        void open.decide(approveReceipt, { failed: "No se pudo aprobar", saved: "Recibo aprobado" })
      }
    >
      Aprobar
    </DecisionButton>
    <span class={text.quieter}>
      La aplicación ayuda a calcular; lo que se aprueba lo responde quien lo revisa.
    </span>
  </div>
);

const IssueAction = ({ open }: ActionsProps): JSX.Element => {
  const [isAsking, setAsking] = useState(false);
  return (
    <>
      <DecisionButton
        {...{ open, variant: "primary", size: "lg", icon: "receipt-text", isBlock: true }}
        isDisabled={receiptStops(open.receipt.value).length > 0}
        onClick={() => setAsking(true)}
      >
        Emitir
      </DecisionButton>
      {isAsking && <IssueDialog open={open} onClose={() => setAsking(false)} />}
    </>
  );
};

const actions = {
  draft: ["payroll.manage", SendAction],
  review: ["payroll.review", ApproveAction],
  approved: ["payroll.issue", IssueAction],
  issued: null,
  voided: null,
} as const;

export const MainAction = ({ open }: ActionsProps): JSX.Element | null => {
  const found = actions[open.receipt.value.status];
  if (!found) return null;
  const [permission, Action] = found;
  return canDo(permission) ? <Action open={open} /> : null;
};

const DeleteDraft = ({ open }: ActionsProps): JSX.Element => {
  const navigate = useNavigate();
  const [isAsking, setAsking] = useState(false);
  const remove = (): void => {
    const { id, version: seen } = open.receipt.value;
    setAsking(false);
    void savePayroll((key) => deleteDraft({ id, seen }, key), {
      ...{ failed: "No se pudo borrar el borrador", saved: "Se borró el borrador" },
      reload: () => navigate("/payslips"),
    });
  };
  return (
    <>
      <DecisionButton open={open} variant="danger" icon="trash-2" onClick={() => setAsking(true)}>
        Borrar el borrador
      </DecisionButton>
      {isAsking && (
        <Overlay
          title="¿Borrar el borrador?"
          icon="trash-2"
          foot={
            <OverlayFoot back={{ onClick: () => setAsking(false) }}>
              <Button variant="dangerStrong" data-shortcut="window.main" onClick={remove}>
                Borrar
              </Button>
            </OverlayFoot>
          }
          onClose={() => setAsking(false)}
        >
          Se pierde lo que se anotó del mes. Se puede hacer otro.
        </Overlay>
      )}
    </>
  );
};

// What whoever prepares may undo.
export const BackActions = ({ open }: ActionsProps): JSX.Element | null => {
  const { status } = open.receipt.value;
  if (!canDo("payroll.manage")) return null;
  if (status === "draft") return <DeleteDraft open={open} />;
  if (status !== "review" && status !== "approved") return null;
  const words = { failed: "No se pudo volver a borrador", saved: "Volvió a borrador" };
  return (
    <DecisionButton open={open} icon="undo-2" onClick={() => void open.decide(backToDraft, words)}>
      Volver a borrador
    </DecisionButton>
  );
};
