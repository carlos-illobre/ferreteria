// RF-US-10 RF-US-02 RF-US-29: the computer's code over the screen, next to what to do with it on the phone, and its
// countdown: to sign in again or to confirm who acts.
import type { ComponentChildren, JSX } from "preact";
import { QrCode } from "@features/login/components/QrCode";
import type { ComputerCode } from "@features/login/components/useComputerCode";
import styles from "./CodeScan.module.css";

export interface CodeScanProps {
  qr: ComputerCode;
  label: string;
  // What to do on the phone, in order.
  steps: ComponentChildren[];
}

const clock = (left: number): string => `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

export const CodeScan = ({ qr, label, steps }: CodeScanProps): JSX.Element => (
  <>
    <div class={styles.scan}>
      <div class={styles.qrBox}>
        <QrCode
          modules={qr.modules}
          size={qr.size}
          label={label}
          isRenewing={qr.isRenewing}
          isRead={qr.isRead}
          onRead={qr.onSimulatedRead}
        />
      </div>
      <ol class={styles.steps}>
        {steps.map((step, index) => (
          <li key={index}>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
    <p class={styles.renew}>
      El código cambia en <b>{clock(qr.left)}</b> y sirve una sola vez.
    </p>
  </>
);
