// CU-13 RF-CO-02 RF-CO-07
import type { JSX } from "preact";
import { Button, Card, CardBody, Help, Skeleton } from "@lib/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@lib/theme/text.module.css";
import type { DeliveryNote } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { totalText } from "../receiveTexts";
import { DoneView } from "./DoneView";
import { ReadBoxes } from "./ReadBoxes";
import { ReadNotices } from "./ReadNotices";
import { ReceivedTable } from "./ReceivedTable";
import styles from "./ReadCard.module.css";

const TITLES = { photo: "", reading: "Leyendo la foto…", verify: "Lo que se leyó", done: "Recibido" };

const ReadHelp = (): JSX.Element => (
  <Help title="Revisar lo leído" width={360}>
    <p>La foto se lee sola: proveedor, número, fecha y cada renglón.</p>
    <p>
      Cada renglón se busca en las listas y en el <b>pedido abierto</b> de ese proveedor.
    </p>
    <ul class={styles.helpList}>
      <li>
        <b>Coincide</b>: está todo bien.
      </li>
      <li>
        <b>Dudoso</b>: no se leyó claro, revisalo.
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
      <ReadNotices />
      <ReceivedTable />
      <div class={styles.foot}>
        <span class={`${text.quiet} ${styles.grow}`}>{totalText(receive.lines.value)}</span>
        <Button
          variant="primary"
          size="lg"
          icon="package-check"
          isBusy={receive.isConfirming.value}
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

// What was read from the photo, to check it against the order and confirm it (docs/ux/maqueta .ver).
export const ReadCard = (): JSX.Element => {
  const receive = useReceive();
  const note = receive.note.value;
  const head = (
    <>
      <h2 class={`${text.section} ${styles.title}`}>{TITLES[receive.step.value]}</h2>
      <ReadHelp />
    </>
  );
  return (
    <Card head={head} isHeadTight isFill isPop delay={100}>
      {note && receive.step.value !== "reading" ? <Read note={note} /> : <Reading />}
    </Card>
  );
};
