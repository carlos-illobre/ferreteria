// CU-01 CU-26
// RF-US-02 RF-US-29 RF-RS-67: a one-time code: the computer's, or the one that links an employee's phone.
import type { HTMLAttributes, JSX } from "preact";
import isotype from "./isotipo.svg";
import styles from "./QrCode.module.css";

// The three finder squares, the same in every code but for how far apart: drawn apart from its modules (qrPath).
const finderAt = (x: number, y: number): string =>
  `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
const findersOf = (size: number): string => finderAt(0, 0) + finderAt(size - 7, 0) + finderAt(0, size - 7);

export interface QrCodeProps {
  modules: string;
  // Modules on each side.
  size: number;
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
  size,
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
    <svg class={styles.code} viewBox={`0 0 ${size} ${size}`} shape-rendering="crispEdges" aria-hidden="true">
      <rect width={size} height={size} fill="#fff" />
      <g fill="#280D5F" fill-rule="evenodd">
        <path d={findersOf(size)} />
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
