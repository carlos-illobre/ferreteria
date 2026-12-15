import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import { useExit } from "../useExit/useExit";
import { toastList, type ToastAction, type ToastItem } from "./toastList";
import styles from "./Toast.module.css";

export interface ToastStackProps {
  undoLabel?: string;
}

// The toast's button: it runs, then the toast goes away.
const ToastButton = ({ action, onDone }: { action: ToastAction; onDone: () => void }): JSX.Element => (
  <Button
    size="sm"
    class={styles.undo}
    onClick={() => {
      action.onClick();
      onDone();
    }}
  >
    {action.icon && <Icon name={action.icon} size="s" />}
    {action.label}
  </Button>
);

const ToastLead = ({ toast }: { toast: ToastItem }): JSX.Element | null => {
  if (toast.isOk)
    return (
      <span class={styles.ok}>
        <Icon name="check" size="s" />
      </span>
    );
  return toast.icon ? <Icon name={toast.icon} /> : null;
};

const Toast = ({ toast, undoLabel }: { toast: ToastItem; undoLabel: string }): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useExit(ref, { isIn: styles.isIn, isOut: styles.isOut, ms: 260 });
  useEffect(() => {
    requestAnimationFrame(() => setIsIn(true));
  }, []);
  const hide = (): void => {
    toastList.value = toastList.value.filter(({ id }) => id !== toast.id);
  };
  return (
    <div ref={ref} class={`${styles.toast} ${isIn ? styles.isIn : ""}`} role="status">
      <ToastLead toast={toast} />
      <span class={styles.text}>{toast.text}</span>
      {toast.onUndo && (
        <ToastButton action={{ label: undoLabel, icon: "undo-2", onClick: toast.onUndo }} onDone={hide} />
      )}
      {toast.action && <ToastButton action={toast.action} onDone={hide} />}
    </div>
  );
};

export const ToastStack = ({ undoLabel = "Deshacer" }: ToastStackProps): JSX.Element => (
  <div class={styles.stack}>
    {toastList.value.map((toast) => (
      <Toast key={toast.id} toast={toast} undoLabel={undoLabel} />
    ))}
  </div>
);
