import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import { useExit } from "../useExit/useExit";
import { toastList, type ToastItem } from "./toastList";
import styles from "./Toast.module.css";

export interface ToastStackProps {
  undoLabel?: string;
}

const Toast = ({ toast, undoLabel }: { toast: ToastItem; undoLabel: string }): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useExit(ref, { isIn: styles.isIn, isOut: styles.isOut, ms: 260 });
  useEffect(() => {
    requestAnimationFrame(() => setIsIn(true));
  }, []);
  const undo = (): void => {
    toast.onUndo?.();
    toastList.value = toastList.value.filter(({ id }) => id !== toast.id);
  };
  return (
    <div ref={ref} class={`${styles.toast} ${isIn ? styles.isIn : ""}`} role="status">
      {toast.isOk ? (
        <span class={styles.ok}>
          <Icon name="check" size="s" />
        </span>
      ) : (
        toast.icon && <Icon name={toast.icon} />
      )}
      <span class={styles.text}>{toast.text}</span>
      {toast.onUndo && (
        <Button size="sm" class={styles.undo} onClick={undo}>
          <Icon name="undo-2" size="s" />
          {undoLabel}
        </Button>
      )}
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
