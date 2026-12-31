// CU-26 RF-RS-67 RF-RS-68 RF-RS-70 RF-RS-72 ADR-0063: the page an employee opens on their phone, without an account: the counter's QR links the phone, the link of a mail opens one receipt. Until the
// fingerprint is put it says nothing of anybody.
import type { JSX } from "preact";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import logo from "@domain/Brand/logo.svg";
import { Tooltips } from "@modules/ui-kit/client/ui/Tooltips/Tooltips";
import { theme } from "@modules/ui-kit/client/theme/theme";
import { LinkPhone } from "./components/LinkPhone";
import { OpenReceipt } from "./components/OpenReceipt";
import { PageMessage } from "./components/PageMessage";
import type { AskedPage } from "./pageAddress";
import styles from "./ReceiptPage.module.css";

const Asked = ({ asked }: { asked: AskedPage }): JSX.Element => {
  if (asked?.kind === "link") return <LinkPhone code={asked.code} />;
  if (asked) return <OpenReceipt token={asked.token} />;
  return (
    <PageMessage title="Recibos de sueldo">
      <p>Abrí otra vez el enlace que te llegó por correo. Si vuelve a pasar, pedí el recibo en papel.</p>
      <p>Si estabas vinculando el celular, pedí en el local que te muestren otro código.</p>
    </PageMessage>
  );
};

export const ReceiptPageScreen = ({ asked }: { asked: AskedPage }): JSX.Element => (
  <main class={styles.page}>
    <div class={styles.column}>
      <img class={styles.logo} src={theme.mode.value === "dark" ? logoDark : logo} alt="Ferrebress" />
      <Asked asked={asked} />
    </div>
    <Tooltips />
  </main>
);
