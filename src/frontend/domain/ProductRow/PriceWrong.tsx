// RF-LP-24: «Está mal»: whoever sees the row says that the price is not that one, with a line if they want; then it is in doubt until somebody who imports
// lists settles it.
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, ForeignText, Input, Notice } from "@modules/ui-kit/client/ui/index";
import { useUnsaved } from "@lib/router/useUnsaved";
import type { PriceDoubt, ProductRow } from "@shared/lists/productRowTypes";
import { otherAnswerLetters } from "@shared/lists/schemas";
import { canDo } from "../Access/canDo";
import type { ProductRowStore } from "./createProductRow";
import { doubtText } from "./rowTexts";
import styles from "./SupplierRow.module.css";

const noteId = "price-wrong-note";

const Doubted = ({ doubt, store }: { doubt: PriceDoubt; store: ProductRowStore }): JSX.Element => (
  <Notice tone="urgent" icon="triangle-alert">
    <span class={styles.doubt}>
      <b>Precio en duda</b>
      <ForeignText>{doubtText(doubt)}</ForeignText>
      {canDo("lists.import") ? (
        <span class={styles.buttons}>
          <Button size="sm" isBusy={store.sending.value === "right"} onClick={() => store.settle("right")}>
            El precio está bien
          </Button>
          <Button
            size="sm"
            isBusy={store.sending.value === "corrected"}
            onClick={() => store.settle("corrected")}
          >
            Ya se corrigió
          </Button>
        </span>
      ) : (
        <span>Se puede vender igual. Lo resuelve quien importa listas.</span>
      )}
    </span>
  </Notice>
);

const Telling = ({ store }: { store: ProductRowStore }): JSX.Element => {
  const form = useRef<HTMLDivElement>(null);
  useUnsaved(() => (store.note.value ?? "").trim() !== "");
  // The whole of it in sight, its buttons too: the cursor in the box brings only the box.
  useEffect(
    () =>
      form.current?.scrollIntoView({
        block: "nearest",
        behavior: isMotionReduced() ? "auto" : "smooth",
      }),
    [],
  );
  return (
    <div ref={form} class={styles.tell}>
      <label class={text.row} for={noteId}>
        ¿Qué está mal? <span class={text.quieter}>· opcional</span>
      </label>
      <Input
        id={noteId}
        rows={2}
        hasFocus
        value={store.note.value ?? ""}
        maxLength={otherAnswerLetters}
        placeholder="Por ejemplo: en la factura vino a $ 8.400"
        onInput={(value) => (store.note.value = value)}
      />
      <span class={text.quieter}>
        Queda «precio en duda» hasta que alguien lo revise. Se puede vender igual.
      </span>
      <div class={styles.buttons}>
        <Button size="sm" variant="plain" onClick={() => (store.note.value = null)}>
          Cancelar
        </Button>
        <Button size="sm" variant="soft" isBusy={store.sending.value === "report"} onClick={store.report}>
          Avisar que está mal
        </Button>
      </div>
    </div>
  );
};

export interface PriceWrongProps {
  row: ProductRow;
  store: ProductRowStore;
  links: ComponentChildren;
}

export const PriceWrong = ({ row: { doubt }, store, links }: PriceWrongProps): JSX.Element => {
  if (doubt)
    return (
      <>
        <div class={styles.buttons}>{links}</div>
        <Doubted doubt={doubt} store={store} />
      </>
    );
  const isTelling = store.note.value !== null;
  return (
    <>
      <div class={styles.buttons}>
        {links}
        {!isTelling && (
          <Button size="sm" variant="danger" onClick={() => (store.note.value = "")}>
            Está mal
          </Button>
        )}
      </div>
      {isTelling && <Telling store={store} />}
    </>
  );
};
