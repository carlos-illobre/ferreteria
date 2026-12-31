// CU-03 RF-AN-02 RF-CO-08 RF-LP-02
import { canDo } from "@domain/Access/canDo";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import { isAskingParser } from "../parserRequestActions";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, DecisionButtons, Pill } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { useAnomalies } from "../useAnomalies";
import { ChooseProduct } from "./ChooseProduct";
import styles from "./AnomalySide.module.css";

export interface ResolveButtonsProps {
  anomaly: Anomaly;
  comment: string;
  // The phone's page: both buttons across, and it closes before resolving.
  onDone?: () => void;
}

// Without a way to resolve it in one tap, it is only marked reviewed: that one waits for the comment.
const MARK_REVIEWED = "Marcar revisada";

export const needsComment = (anomaly: Anomaly): boolean => anomaly.fix === MARK_REVIEWED;

// RF-CO-08: a provisional product's other way opens the product finder.
const CHOOSE = "Elegir otro";

// RF-AN-02 RF-US-22: the products to choose from come from the device's catalogue, which asks for a permission of its own.
const lackingFor = ({ alt }: Anomaly): string | null =>
  alt === CHOOSE && !canDo(...catalogReaders)
    ? "Para elegir otro producto hace falta el permiso «Ver productos»."
    : null;

interface OtherWay {
  onOther: () => void;
  // «Elegir otro»: the product finder is open.
  isChoosing: boolean;
  onPick: (product: { id: string; name: string }) => void;
  onClose: () => void;
}

// The other button: it goes to the operation («Ver la venta») without a one-tap way, opens the product finder
// («Elegir otro») or resolves in one tap. The phone's page closes (onDone) once it is decided.
const useOtherWay = (anomaly: Anomaly, comment: string, onDone?: () => void): OtherWay => {
  const store = useAnomalies();
  const navigate = useNavigate();
  const [isChoosing, setIsChoosing] = useState(false);
  return {
    onOther: () => {
      if (anomaly.alt === CHOOSE) return setIsChoosing(true);
      onDone?.();
      if (needsComment(anomaly)) navigate(anomaly.origin);
      else store.resolve(anomaly, "other", comment.trim());
    },
    isChoosing,
    onPick: (product) => {
      setIsChoosing(false);
      onDone?.();
      store.link(anomaly, product, comment.trim());
    },
    onClose: () => setIsChoosing(false),
  };
};

const parserWaitingOn = ({ detail }: Anomaly): string | null =>
  detail?.type === "parser" && detail.request?.state === "waiting" ? detail.request.on : null;

// RF-LP-02: the parser was asked for; only discarding the file is left until it arrives.
const Asked = (props: { on: string; isWide: boolean; onOther: () => void }): JSX.Element => (
  <>
    <Pill tone="urgent" icon="hourglass" size="lg" class={`${styles.done} ${styles.asked}`}>
      Lector pedido el {props.on}
    </Pill>
    <Button variant="plain" size={props.isWide ? "md" : "sm"} isBlock={props.isWide} onClick={props.onOther}>
      Descartar la planilla
    </Button>
  </>
);

// Only «Marcar revisada» waits for the comment; the other button only goes to the operation.
const waitingFor = (anomaly: Anomaly, comment: string): string | null =>
  needsComment(anomaly) && !comment.trim() ? "Primero escribí un comentario." : null;

// The suggested way and the other, each resolving in one tap (RF-AN-02); the suggested one shows its
// spinner while the backend applies it.
export const ResolveButtons = ({ anomaly, comment, onDone }: ResolveButtonsProps): JSX.Element => {
  const store = useAnomalies();
  const [isBusy, setIsBusy] = useState(false);
  const other = useOtherWay(anomaly, comment, onDone);
  if (anomaly.review)
    return (
      <Pill tone="success" icon="circle-check" class={styles.done}>
        {anomaly.review.label}
      </Pill>
    );
  // The phone's page closes at once, so only the computer shows the wait.
  const fix = (): void => {
    if (onDone) onDone();
    else setIsBusy(true);
    void store.fix(anomaly, comment.trim()).then(() => setIsBusy(false));
  };
  const askedOn = parserWaitingOn(anomaly);
  if (askedOn) return <Asked on={askedOn} isWide={Boolean(onDone)} onOther={other.onOther} />;
  return (
    <>
      <DecisionButtons
        mainLabel={anomaly.fix}
        otherLabel={anomaly.alt}
        mainIcon={onDone ? undefined : "check"}
        isWide={Boolean(onDone)}
        isBusy={isBusy}
        offWhy={waitingFor(anomaly, comment)}
        otherOffWhy={lackingFor(anomaly)}
        mainShortcut="anomalies.solve"
        // RF-TE-24: it opens a public request, with neither undo nor confirmation.
        isMainAsked={isAskingParser(anomaly)}
        onMain={fix}
        onOther={other.onOther}
      />
      {other.isChoosing && <ChooseProduct onPick={other.onPick} onClose={other.onClose} />}
    </>
  );
};
