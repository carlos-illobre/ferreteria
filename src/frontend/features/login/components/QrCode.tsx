import type { JSX } from "preact";
import isotype from "../assets/isotipo.svg";
import { qrModules } from "./qrModules";
import styles from "./QrCode.module.css";

export interface QrCodeProps {
  modules: string;
  isRenewing: boolean;
  isRead: boolean;
  onRead: () => void;
}

// RF-US-02: the computer's one-time code. Until the backend exists, tapping it plays the phone reading it.
export const QrCode = ({ modules, isRenewing, isRead, onRead }: QrCodeProps): JSX.Element => (
  <div
    class={`${styles.qr} ${isRenewing ? styles.isRenewing : ""} ${isRead ? styles.isRead : ""}`}
    role="button"
    tabIndex={0}
    aria-label="Código para entrar"
    data-tip="Tocalo para simular que el celular lo leyó"
    onClick={onRead}
    onKeyDown={(event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onRead();
    }}
  >
    <svg class={styles.code} viewBox="0 0 29 29" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="29" height="29" fill="#fff" />
      <g fill="#280D5F" fill-rule="evenodd">
        <path d={qrModules.finders} />
        <path d={modules} />
      </g>
    </svg>
    <span class={styles.iso} aria-hidden="true">
      <img src={isotype} alt="" />
    </span>
    <span class={styles.read} aria-live="polite">
      <span class={styles.ok} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      {isRead && (
        <>
          <b>Leído</b>
          <small>Esperando la huella</small>
        </>
      )}
    </span>
  </div>
);
