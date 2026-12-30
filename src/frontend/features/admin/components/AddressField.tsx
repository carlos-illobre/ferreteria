// CU-01 RF-US-01 RF-US-34: the address to authorize: «@gmail.com» is already there until an «@» is typed; under it, the
// whole address it will be and «¿Quisiste decir…?».
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { safeParse } from "valibot";
import { Input, LinkButton, useAfterDelay } from "@modules/ui-kit/client/ui/index";
import { userEmailSchema } from "@shared/admin/schemas";
import { textLimits } from "@shared/bounds/textLimits";
import { domainAdvice } from "@shared/mail/domainAdvice";
import { usualMailEnding } from "@shared/mail/usualMailEnding";
import { wholeAddress } from "@shared/mail/wholeAddress";
import styles from "./AddressField.module.css";

export interface AddressFieldProps {
  value: string;
  id?: string;
  label?: string;
  isMain?: true;
  isInvalid: boolean;
  onInput: (value: string) => void;
  onEnter: () => void;
}

// «gmail.co» is on the way to «gmail.com»: only a pause tells that they stopped there, and no event says so.
const useAdvice = (address: string): string | undefined => {
  const advice = domainAdvice(address);
  const isPaused = useAfterDelay(Boolean(advice?.isUnfinished), 1000);
  return advice && (isPaused || !advice.isUnfinished) ? advice.address : undefined;
};

export const AddressField = (props: AddressFieldProps): JSX.Element => {
  const field = useRef<HTMLInputElement>(null);
  const address = wholeAddress(props.value);
  const { success, output } = safeParse(userEmailSchema, { email: address });
  const advice = useAdvice(address);
  const correct = (meant: string): void => {
    props.onInput(meant);
    field.current?.focus();
  };
  return (
    <div class={styles.address}>
      <Input
        {...props}
        inputRef={field}
        placeholder="correo"
        suffix={props.value.includes("@") ? "" : usualMailEnding}
        groupClass={styles.group}
        maxLength={textLimits.email}
      />
      <div class={styles.said} role="status">
        {success && (
          <span>
            Se va a autorizar a <b>{output.email}</b>
          </span>
        )}
        {advice && (
          <LinkButton class={styles.advice} onClick={() => correct(advice)}>
            ¿Quisiste decir {advice}?
          </LinkButton>
        )}
      </div>
    </div>
  );
};
