// CU-13 CU-18 RF-CO-02 RF-CO-07 RF-GE-09 RF-GE-10
import type { JSX } from "preact";
import { Button, Card, CardBody, Help, Skeleton } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { UnreadNotice } from "@domain/ReceiptUpload/UnreadNotice";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { isUnread, SAVING_PHOTO } from "@domain/ReceiptUpload/aiSpend";
import type { DeliveryNote } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { totalText } from "../receiveTexts";
import { DoneView } from "./DoneView";
import { ManualFind } from "./ManualFind";
import { ReadBoxes } from "./ReadBoxes";
import { ReadNotices } from "./ReadNotices";
import { ReceivedTable } from "./ReceivedTable";
import styles from "./ReadCard.module.css";

const TITLES = {
  photo: "",
  reading: "Leyendo la foto…",
  failed: "Lo que se leyó",
  verify: "Lo que se leyó",
  done: "Recibido",
};

// RF-GE-10: with no AI chosen, what the photo says is typed looking at it.
const READ_HELP = {
  read: { title: "Revisar lo leído", how: "La foto se lee sola: proveedor, número, fecha y cada renglón." },
  unread: {
    title: "Cargar los datos",
    how: "Las fotos todavía no se leen solas: cargá proveedor, número, fecha y cada renglón mirando la foto.",
  },
};

const titleOf = (step: keyof typeof TITLES): string =>
  step === "reading" && isUnread() ? SAVING_PHOTO : TITLES[step];

const ReadHelp = ({ help }: { help: (typeof READ_HELP)["read"] }): JSX.Element => (
  <Help title={help.title} width={360}>
    <p>{help.how}</p>
    <p>
      Cada renglón se busca en las listas y en el <b>pedido abierto</b> de ese proveedor.
    </p>
    <ul class={styles.helpList}>
      <li>
        <b>Coincide</b>: está todo bien.
      </li>
      <li>
        <b>Distinto al pedido</b>: llegó otra cantidad o vino algo que no se pidió.
      </li>
    </ul>
    <p>Podés corregir cualquier cantidad tocándola antes de confirmar.</p>
  </Help>
);

const Reading = (): JSX.Element => (
  <CardBody>
    {[80, 60, 90, 70, 85, 55].map((width) => (
      <Skeleton key={width} width={`${width}%`} />
    ))}
  </CardBody>
);

const Verify = (): JSX.Element => {
  const receive = useReceive();
  const navigate = useNavigate();
  return (
    <>
      {receive.photo.value && <UnreadNotice class={styles.unread} />}
      <ManualFind />
      <ReadNotices />
      <ReceivedTable />
      <div class={styles.foot}>
        <span class={`${text.quiet} ${styles.grow}`}>{totalText(receive.lines.value)}</span>
        <Button
          variant="primary"
          size="lg"
          icon="package-check"
          data-shortcut="receive.main"
          isDisabled={!receive.canConfirm.value}
          onClick={() => receive.confirm(navigate)}
        >
          Confirmar y sumar al stock
        </Button>
      </div>
    </>
  );
};

const Read = ({ note }: { note: DeliveryNote }): JSX.Element => (
  <>
    <ReadBoxes note={note} />
    {useReceive().step.value === "done" ? <DoneView /> : <Verify />}
  </>
);

// RF-GE-09: the reading failed; the photo stays beside it, to read it again or take another.
const Failed = (): JSX.Element => {
  const receive = useReceive();
  return (
    <CardBody>
      <ReadProblem kind="failed" isPanel onRetry={() => void receive.read()} onManual={receive.manual} />
    </CardBody>
  );
};

const Body = (): JSX.Element => {
  const receive = useReceive();
  const note = receive.note.value;
  if (receive.step.value === "failed") return <Failed />;
  return note && receive.step.value !== "reading" ? <Read note={note} /> : <Reading />;
};

// What was read from the photo (or loaded by hand), to check it against the order and confirm it.
export const ReadCard = (): JSX.Element => {
  const receive = useReceive();
  const title = receive.isManual.value && receive.step.value === "verify" ? "Cargar a mano" : null;
  const head = (
    <>
      <h2 class={`${text.section} ${styles.title}`}>{title ?? titleOf(receive.step.value)}</h2>
      <ReadHelp help={READ_HELP[isUnread() ? "unread" : "read"]} />
    </>
  );
  return (
    <Card head={head} isHeadTight isFill isPop delay={100}>
      <Body />
    </Card>
  );
};
