// CU-12 CU-13 RF-CO-01 RF-CO-02
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, CalendarPopover, Icon, Overlay } from "@lib/ui/index";
import { addDays } from "@lib/ui/Calendar/calendarDates";
import { arrivalQuick } from "../arrivalQuick";
import { markSent } from "../boardMoves";
import type { AskedMove } from "../createBoard";
import { useOrders } from "../useOrders";
import styles from "./BoardLayers.module.css";

// «Borrador» → «Enviado»: when it arrives; closing without a day sends the card back.
const Sending = ({ asked }: { asked: AskedMove }): JSX.Element => {
  const orders = useOrders();
  const { today } = orders.settings;
  const isPicked = useRef(false);
  const close = (): void => {
    orders.board.sending.value = null;
    // The calendar closes just before it says the day picked.
    setTimeout(() => isPicked.current || asked.answer(false));
  };
  const pick = (day: string): void => {
    isPicked.current = true;
    markSent(orders, asked.order, day);
    asked.answer(true);
  };
  return (
    <CalendarPopover
      anchor={asked.anchor}
      value={addDays(today, 3)}
      today={today}
      min={addDays(today, 1)}
      title="¿Cuándo llega?"
      quick={arrivalQuick(today)}
      onPick={pick}
      onClose={close}
    />
  );
};

// → «Recibido» or «Recibido parcial»: only with the photo of the delivery note, in Recepción (RF-CO-02).
const Receiving = ({ asked }: { asked: AskedMove }): JSX.Element => {
  const orders = useOrders();
  const navigate = useNavigate();
  const close = (): void => {
    orders.board.receiving.value = null;
    asked.answer(false);
  };
  const foot = (
    <>
      <Button variant="plain" onClick={close}>
        Ahora no
      </Button>
      <span class={styles.spacer} />
      <Button
        variant="soft"
        onClick={() => {
          close();
          navigate("/receive");
        }}
      >
        <Icon name="camera" size="s" />
        Sacarle la foto al remito
      </Button>
    </>
  );
  return (
    <Overlay title={`Recibir el pedido ${asked.order.id}`} icon="package-check" foot={foot} onClose={close}>
      <div class={styles.stack}>
        <p class={styles.body}>
          Se recibe con la <b>foto del remito</b>: se lee, revisás lo que llegó y se suma el stock.
        </p>
        <p class={styles.quiet}>
          El pedido pasa solo a «Recibido» o a «Recibido parcial», según lo que haya llegado.
        </p>
      </div>
    </Overlay>
  );
};

// What a move of the board asks before it is done.
export const BoardLayers = (): JSX.Element => {
  const { sending, receiving } = useOrders().board;
  return (
    <>
      {sending.value && <Sending asked={sending.value} />}
      {receiving.value && <Receiving asked={receiving.value} />}
    </>
  );
};
