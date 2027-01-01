// CU-12 RF-CO-05
// The box of some discounts, «10+5+3 %»: what it has is selected on entering, so what is typed takes its place, and «+5»
// adds one.
import type { JSX } from "preact";
import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Button, ErrorText } from "@modules/ui-kit/client/ui/index";
import { useReplaced } from "@modules/ui-kit/client/ui/MoneyInput/useReplaced";
import { textLimits } from "@shared/bounds/textLimits";
import { chainSaid, chainText } from "@shared/orders/chainText";
import { chainMaxSteps } from "@shared/orders/discountChain";
import { createTyping, type Typing, type TypingFacts } from "../createTyping";
import { useOrder } from "../useOrder";
import styles from "./DiscountBox.module.css";

export interface DiscountBoxProps extends Omit<TypingFacts, "unread"> {
  label: string;
  // In the side card or a sheet: bigger, and with «Sumar otro».
  isBig?: boolean;
  // A line's own, apart from the order's: outlined.
  isOwn?: boolean;
  // Once the order is sent: text, no box (RF-CO-06).
  isReadOnly?: boolean;
  tip?: string;
}

const useTyping = (props: DiscountBoxProps): Typing => {
  const { unread } = useOrder();
  const facts = useRef<TypingFacts>({ ...props, unread });
  facts.current = { ...props, unread };
  const [typing] = useState(() => createTyping(() => facts.current));
  useLayoutEffect(typing.drop, [chainText(props.chain)]);
  // Its window closed, or its line gone, with the cursor in it: that is leaving it too.
  useLayoutEffect(
    () => () => {
      typing.save();
      typing.drop();
    },
    [],
  );
  return typing;
};

const look = (props: DiscountBoxProps, isWrong: boolean): string =>
  [styles.box, props.isBig && styles.big, props.isOwn && styles.own, isWrong && styles.wrong]
    .filter(Boolean)
    .join(" ");

// ↑ and ↓ take the mark somewhere else, though the cursor stays.
const savesWith = /^(Enter|Arrow(Up|Down))$/;

interface WrittenPart {
  props: DiscountBoxProps;
  typing: Typing;
  saidId: string;
}

const Box = ({
  props,
  typing,
  saidId,
  field,
}: WrittenPart & { field: { current: HTMLInputElement | null } }) => {
  useReplaced(field, true);
  const text = typing.text.value ?? chainText(props.chain);
  const isWrong = typing.problem.value !== null;
  return (
    <span data-field="" class={look(props, isWrong)} data-tip={props.tip}>
      <input
        ref={field}
        class={styles.input}
        style={{ width: `${Math.max(text.length, 2) + 0.5}ch` }}
        value={text}
        inputMode="decimal"
        maxLength={textLimits.discounts}
        aria-label={props.label}
        aria-describedby={saidId}
        aria-invalid={isWrong}
        data-more=""
        onInput={(event) => typing.write(event.currentTarget.value)}
        onBlur={typing.save}
        onKeyDown={(event) => savesWith.test(event.key) && typing.save()}
      />
      <span class={styles.percent}>%</span>
    </span>
  );
};

// What is wrong, or what a screen reader says of it, also once it counts.
const Said = ({ props, typing, saidId }: WrittenPart): JSX.Element => (
  <>
    {typing.problem.value ? (
      <ErrorText id={saidId} class={styles.problem}>
        {typing.problem.value}
      </ErrorText>
    ) : (
      <span id={saidId} class={styles.said}>
        {chainSaid(props.chain)}
      </span>
    )}
    <span class={styles.said} aria-live="polite">
      {typing.said.value}
    </span>
  </>
);

const Written = (props: DiscountBoxProps): JSX.Element => {
  const part = { props, typing: useTyping(props), saidId: useId() };
  const field = useRef<HTMLInputElement>(null);
  const canAdd = props.isBig && props.chain.length > 0 && props.chain.length < chainMaxSteps;
  const addOne = (): void => {
    const text = part.typing.addOne();
    const box = field.current as HTMLInputElement;
    // At once: the cursor goes after the «+», with nothing selected.
    box.value = text;
    box.focus();
    box.setSelectionRange(text.length, text.length);
  };
  return (
    <span class={`${styles.both} ${props.isBig ? styles.bigBoth : ""}`}>
      <Box {...part} field={field} />
      {canAdd && (
        // The cursor stays in the box: what is typed there goes on, and nothing moves under the finger.
        <span onMouseDown={(event) => event.preventDefault()}>
          <Button variant="soft" size="sm" icon="plus" onClick={addOne}>
            Sumar otro
          </Button>
        </span>
      )}
      <Said {...part} />
    </span>
  );
};

const Read = ({ chain, isBig, isOwn, tip }: DiscountBoxProps): JSX.Element => (
  <span
    class={[styles.read, isBig && styles.readBig, isOwn && styles.readOwn].filter(Boolean).join(" ")}
    data-tip={tip}
  >
    {`${chainText(chain)} %`}
  </span>
);

export const DiscountBox = (props: DiscountBoxProps): JSX.Element =>
  props.isReadOnly ? <Read {...props} /> : <Written {...props} />;
