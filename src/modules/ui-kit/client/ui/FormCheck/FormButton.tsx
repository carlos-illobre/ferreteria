// RF-GE-14: the main button of a form that is checked, with what is missing next to it. It is off for nothing the person can solve.
import type { JSX } from "preact";
import { useContext } from "preact/hooks";
import { Button, type ButtonProps } from "../Button/Button";
import { FormContext } from "./FormContext";
import { besideButton } from "./formProblems";
import styles from "./FormCheck.module.css";

export type FormButtonProps = Omit<ButtonProps, "isDisabled" | "onClick"> & {
  onSave: () => void;
  // Of a single box, right next to it: what is said under the box is enough.
  isLineless?: boolean;
};

// RF-TE-08: Tab comes to one that deletes or takes away only once something is written in its window.
const isDanger = ({ variant }: Pick<ButtonProps, "variant">): boolean | undefined =>
  variant?.startsWith("danger") || undefined;

export const FormButton = ({ onSave, isLineless, ...look }: FormButtonProps): JSX.Element => {
  const form = useContext(FormContext);
  const text = form && besideButton(form.problems);
  const press = (): void => {
    if (look.isBusy) return;
    if (text === null) onSave();
    else form?.try();
  };
  return (
    <>
      {!isLineless && (
        <span class={styles.line} role="status">
          {form?.isTried && text}
        </span>
      )}
      <Button
        data-shortcut="window.main"
        variant="soft"
        data-danger={isDanger(look)}
        {...look}
        onClick={press}
      />
    </>
  );
};
