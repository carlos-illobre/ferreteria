// CU-26 RF-RS-03 RF-RS-25 RF-RS-51: the one strong thing to do with a receipt in the state it is in, and the way back.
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
import styles from "../Payslips.module.css";

interface ActionsProps {
  open: OpenReceipt;
}

export const MainAction = ({ open }: ActionsProps): JSX.Element | null => {
  const receipt = open.receipt.value;
  if (receipt.status === "draft" && canDo("payroll.manage")) {
    const words = { failed: "No se pudo pasar a revisar", saved: "Pasó a revisar" };
    return (
      <Button
        {...{ variant: "primary", size: "lg", icon: "send", isBlock: true }}
        onClick={() => void open.decide(sendToReview, words)}
      >
        Pasar a revisar
      </Button>
    );
  }
  if (receipt.status !== "review") return null;
  const words = { failed: "No se pudo aprobar", saved: "Recibo aprobado" };
  return (
    <div class={styles.actions}>
      <Button
        {...{ variant: "primary", size: "lg", icon: "badge-check", isBlock: true }}
        isDisabled={receiptStops(receipt).length > 0}
        onClick={() => void open.decide(approveReceipt, words)}
      >
        Aprobar
      </Button>
      <span class={text.quieter}>
        La aplicación ayuda a calcular; lo que se aprueba lo responde quien lo revisa.
      </span>
    </div>
  );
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
      <Button variant="danger" icon="trash-2" onClick={() => setAsking(true)}>
        Borrar el borrador
      </Button>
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
    <Button icon="undo-2" onClick={() => void open.decide(backToDraft, words)}>
      Volver a borrador
    </Button>
  );
};
