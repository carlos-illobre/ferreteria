// CU-01
// RF-US-02 RF-US-29: the computer's one-time code.
import type { HTMLAttributes, JSX } from "preact";
import isotype from "../assets/isotipo.svg";
import styles from "./QrCode.module.css";

// The three finder squares, the same in every code (29 × 29 modules): drawn apart from each code's modules (qrPath).
const FINDERS =
  "M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM22 0h7v7h-7zM23 1v5h5V1zM24 2h3v3h-3zM0 22h7v7H0zM1 23v5h5v-5zM2 24h3v3H2z";

export interface QrCodeProps {
  modules: string;
  // What it is for, for a screen reader; by default, to come in.
  label?: string;
  isRenewing: boolean;
  isRead: boolean;
  // Mocks only: tapping the sample code plays the phone reading it.
  onRead: (() => void) | null;
}

// The sample code of the mocks is a button that plays the phone reading it; the real one is only an image.
const roleOf = (onRead: (() => void) | null): HTMLAttributes<HTMLDivElement> & { "data-tip"?: string } =>
  onRead
    ? {
        role: "button",
        tabIndex: 0,
        "data-tip": "Tocalo para simular que el celular lo leyó",
        onClick: onRead,
        onKeyDown: (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onRead();
        },
      }
    : { role: "img", style: { cursor: "default" } };

export const QrCode = ({
  modules,
  label = "Código para entrar",
  isRenewing,
  isRead,
  onRead,
}: QrCodeProps): JSX.Element => (
  <div
    class={`${styles.qr} ${isRenewing ? styles.isRenewing : ""} ${isRead ? styles.isRead : ""}`}
    aria-label={label}
    {...roleOf(onRead)}
  >
    <svg class={styles.code} viewBox="0 0 29 29" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="29" height="29" fill="#fff" />
      <g fill="#280D5F" fill-rule="evenodd">
        <path d={FINDERS} />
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
