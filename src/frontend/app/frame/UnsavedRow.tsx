// RF-GE-05 (S11 NEW-18, NEW-20): one thing not saved, in the window at «Salir»: sent again or discarded only if the person
// says so.
import type { JSX } from "preact";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import type { NoticeProps } from "@modules/ui-kit/client/ui/Notice/Notice";
import { discardItem, retryItem, type UnsavedItem } from "../leaving";
import { nameOf, stateText } from "../unsavedTexts";
import styles from "./UnsavedLayer.module.css";

const looks = {
  failed: { tone: "error", icon: "circle-alert" },
  unsure: { tone: "urgent", icon: "circle-help" },
  waiting: { tone: "neutral", icon: "hourglass" },
} as const satisfies Record<string, Pick<NoticeProps, "tone" | "icon">>;

export const UnsavedRow = ({ item, isRetried }: { item: UnsavedItem; isRetried: boolean }): JSX.Element => (
  <Notice {...looks[item.state]}>
    <span class={styles.name}>{nameOf(item)}</span>
    {stateText(item, isRetried)}
    {item.state !== "waiting" && (
      <span class={styles.buttons}>
        <Button size="sm" icon="refresh-cw" onClick={() => retryItem(item)}>
          Reintentar
        </Button>
        <Button size="sm" variant="plain" onClick={() => discardItem(item)}>
          Descartar
        </Button>
      </span>
    )}
  </Notice>
);
