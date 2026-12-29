// RF-GE-14: the boxes of a form that is checked: it knows which ones the person left.
import type { ComponentChildren, JSX } from "preact";
import { useContext } from "preact/hooks";
import { Stack } from "../Stack/Stack";
import { FormContext } from "./FormContext";
import styles from "./FormCheck.module.css";

export const FormBody = ({ children }: { children: ComponentChildren }): JSX.Element => {
  const form = useContext(FormContext);
  return (
    <div class={styles.body} onFocusOut={(event) => form?.leave((event.target as HTMLElement).id)}>
      <Stack isOneColumn>{children}</Stack>
    </div>
  );
};
