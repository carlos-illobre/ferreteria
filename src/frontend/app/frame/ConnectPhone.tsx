// RF-US-06 RF-US-02 RF-IN-11: «Escanear» or a product's photo on a computer with no phone connected: why it cannot use
// one, and the code that connects it. It goes on by itself once the phone is in with the same account.
import type { JSX } from "preact";
import { Empty } from "@modules/ui-kit/client/ui/index";
import type { ConnectPhoneProps } from "@domain/LinkedPhone/phoneConnect";
import { session } from "../session";
import { CodeScan } from "./CodeScan";
import { useConnectPhone } from "./useConnectPhone";
import styles from "./ConnectPhone.module.css";

const Approved = (): JSX.Element => (
  <Empty icon="smartphone" iconSize="xl" title="Conectando el celular" badgeMotion="pulse" isEntering>
    <p class={styles.sub}>
      Dejá Ferrebress abierto en el celular. Si ahí entró otra cuenta no se conecta: tiene que ser{" "}
      <b>{session.user.email}</b>.
    </p>
  </Empty>
);

export const ConnectPhone = (props: ConnectPhoneProps): JSX.Element => {
  const code = useConnectPhone(props);
  if (code.isApproved) return <Approved />;
  return (
    <div class={styles.connect}>
      <h3 class={styles.title}>No hay ningún celular conectado</h3>
      <p class={styles.sub}>
        Conectá el tuyo y {props.todo} con él. Si ya entraste con tu cuenta, alcanza con abrir Ferrebress en
        el celular.
      </p>
      <CodeScan
        qr={code}
        label="Código para conectar el celular"
        steps={[
          "Apuntá la cámara del celular a este código.",
          <>
            Poné la huella de tu cuenta, <b>{session.user.email}</b>. Esta ventana sigue sola.
          </>,
        ]}
      />
    </div>
  );
};
