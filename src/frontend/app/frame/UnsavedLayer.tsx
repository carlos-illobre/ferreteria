// RF-GE-05 CU-01 (S11 NEW-7): «Salir» with something not saved: each thing with its buttons; staying, which has the cursor,
// or leaving without them, knowing they are lost.
import type { JSX } from "preact";
import { Button, Overlay, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { canDo } from "@domain/Access/canDo";
import { leaveWithout, leaving, stay, type Leaving } from "../leaving";
import { lostText } from "../unsavedTexts";
import { UnsavedRow } from "./UnsavedRow";
import styles from "./UnsavedLayer.module.css";

// Staying from the first moment, so the cursor is on it whatever comes after.
const Foot = ({ isFirst }: { isFirst: boolean }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <>
      <Button variant="primary" size="lg" isBlock data-cancel onClick={stay}>
        <span>Quedarme</span>
      </Button>
      {!isFirst && (
        <Button variant="plain" size={isPhone ? "md" : "sm"} isBlock={isPhone} onClick={leaveWithout}>
          Salir igual
        </Button>
      )}
    </>
  );
};

const Question = ({ items, retried }: Leaving): JSX.Element => (
  <Stack gap="s3">
    <Stack gap="s2" class={styles.list}>
      {items.map((item) => (
        <UnsavedRow key={`${item.tab} ${item.id}`} item={item} isRetried={retried.has(item.id)} />
      ))}
    </Stack>
    <p class={text.body}>{lostText(items, canDo("sales.paper"))}</p>
  </Stack>
);

export const UnsavedLayer = (): JSX.Element | null => {
  const now = leaving.value;
  if (!now) return null;
  const isFirst = now.items.length === 0;
  return (
    <Overlay
      title={isFirst ? "Guardando antes de salir" : "Falta guardar algo antes de salir"}
      icon="cloud-off"
      isIconDesktopOnly
      isFootStacked
      foot={<Foot isFirst={isFirst} />}
      closeLabel="Quedarme"
      width={500}
      onClose={stay}
    >
      {isFirst ? (
        <p class={text.body}>Falta guardar lo último que hiciste. Es un momento.</p>
      ) : (
        <Question {...now} />
      )}
    </Overlay>
  );
};
