// RF-GE-02 RF-GE-05 RNF-08: the toasts on screen, with «Deshacer» and «Reintentar».
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import { useExit } from "../useExit/useExit";
import { FailureBody } from "./FailureBody";
import { showToast } from "./showToast";
import { toastList, type ToastAction, type ToastItem } from "./toastList";
import { toastSettings } from "./toastSettings";
import styles from "./Toast.module.css";

export interface ToastStackProps {
  undoLabel?: string;
  retryLabel?: string;
  closeLabel?: string;
  // The data-shortcut of the last «Deshacer».
  undoShortcut?: string | undefined;
}

type Labels = Required<Omit<ToastStackProps, "undoShortcut">>;

// The toast's button: it runs, then the toast goes away.
const ToastButton = ({
  action,
  shortcut,
  onDone,
}: {
  action: ToastAction;
  shortcut?: string | undefined;
  onDone: () => void;
}): JSX.Element => (
  <Button
    data-shortcut={shortcut}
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

// «Deshacer» runs the undo and, with undoneText, says it was undone.
const undoOf = ({ onUndo, undoneText }: ToastItem, label: string): ToastAction | null => {
  if (!onUndo) return null;
  const onClick = (): void => {
    onUndo();
    if (undoneText) showToast({ text: undoneText, icon: "undo-2" });
  };
  return { label, icon: "undo-2", onClick };
};

// What a usual toast says: its lead, the text and its buttons.
const ToastBody = ({
  toast,
  labels,
  undoShortcut,
  hide,
}: {
  toast: ToastItem;
  labels: Labels;
  undoShortcut: string | undefined;
  hide: () => void;
}): JSX.Element => {
  if (toast.failure)
    return (
      <FailureBody
        text={toast.text}
        failure={toast.failure}
        retryLabel={labels.retryLabel}
        closeLabel={labels.closeLabel}
        onDone={hide}
      />
    );
  const undo = undoOf(toast, labels.undoLabel);
  return (
    <>
      <ToastLead toast={toast} />
      <span class={styles.text}>{toast.text}</span>
      {undo && <ToastButton action={undo} shortcut={undoShortcut} onDone={hide} />}
      {toast.action && <ToastButton action={toast.action} onDone={hide} />}
    </>
  );
};

interface ToastProps {
  toast: ToastItem;
  labels: Labels;
  undoShortcut: string | undefined;
}

const Toast = ({ toast, labels, undoShortcut }: ToastProps): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useExit(ref, { isIn: styles.isIn, isOut: styles.isOut, ms: 260 });
  useEffect(() => {
    requestAnimationFrame(() => setIsIn(true));
  }, []);
  const hide = (): void => {
    toastList.value = toastList.value.filter(({ id }) => id !== toast.id);
  };
  const look = toast.failure ? styles.failure : "";
  return (
    <div
      ref={ref}
      class={`${styles.toast} ${look} ${isIn ? styles.isIn : ""}`}
      role={toast.failure ? "alert" : "status"}
    >
      <ToastBody toast={toast} labels={labels} undoShortcut={undoShortcut} hide={hide} />
    </div>
  );
};

export const ToastStack = ({
  undoLabel = "Deshacer",
  retryLabel = "Reintentar",
  closeLabel = "Cerrar",
  undoShortcut,
}: ToastStackProps): JSX.Element => {
  const shown = toastList.value.filter(({ failure }) => !failure || toastSettings.showsFailures());
  const lastUndo = toastList.value.findLast(({ onUndo }) => onUndo);
  return (
    <div class={styles.stack}>
      {shown.map((toast) => (
        <Toast
          key={toast.id}
          toast={toast}
          labels={{ undoLabel, retryLabel, closeLabel }}
          undoShortcut={toast === lastUndo ? undoShortcut : undefined}
        />
      ))}
    </div>
  );
};
