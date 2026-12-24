// CU-13
import type { JSX } from "preact";
import { Fragment } from "preact";
import { Help, useViewport } from "@modules/ui-kit/client/ui/index";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import { useReceive } from "../useReceive";
import styles from "./ReceiveSteps.module.css";

const NAMES = {
  desktop: ["Sacar la foto", "Revisar lo leído", "Sumar al stock"],
  phone: ["Foto", "Revisar", "Listo"],
};

// RF-GE-10: with no AI chosen the photo is not read: its data is typed looking at it.
const UNREAD_NAMES = { ...NAMES, desktop: ["Sacar la foto", "Cargar los datos", "Sumar al stock"] };

const beforeStock = (): string =>
  isUnread()
    ? "Las fotos todavía no se leen solas: antes de sumar al stock cargás los datos mirando la foto."
    : "Antes de sumar al stock revisás lo leído y corregís lo que haga falta.";

// Loaded by hand (RF-GE-08, RF-GE-09): nothing was photographed or read.
const MANUAL_NAMES = {
  desktop: ["Cargar a mano", "Revisar", "Sumar al stock"],
  phone: ["A mano", "Revisar", "Listo"],
};

const CURRENT = { photo: 1, reading: 1, failed: 1, verify: 2, done: 3 };

const classOf = (number: number, current: number): string => {
  if (number < current) return `${styles.step} ${styles.isDone}`;
  return `${styles.step} ${number === current ? styles.isOn : ""}`;
};

// The three steps of CU-13, the current one marked.
export const ReceiveSteps = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const receive = useReceive();
  const current = CURRENT[receive.step.value];
  const unread = isUnread() ? UNREAD_NAMES : NAMES;
  const names = (receive.isManual.value ? MANUAL_NAMES : unread)[isPhone ? "phone" : "desktop"];
  return (
    <div class={styles.steps}>
      {names.map((name, index) => (
        <Fragment key={name}>
          {index > 0 && <span class={styles.line} />}
          <span class={classOf(index + 1, current)}>
            <b class={styles.mark}>{index + 1 < current ? "✓" : index + 1}</b>
            {name}
          </span>
        </Fragment>
      ))}
      {!isPhone && (
        <>
          <span class={styles.grow} />
          <Help title="Recibir con una foto">
            <p>Sacale una foto al remito o a la factura con el celular, de frente y con buena luz.</p>
            <p>{beforeStock()}</p>
          </Help>
        </>
      )}
    </div>
  );
};
