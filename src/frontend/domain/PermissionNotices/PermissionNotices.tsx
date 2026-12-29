// ADR-0047 §9 RF-US-21: the notices by permission of one place of a screen, newest first, each with when. The screen
// passes the notices the server sent with its data; this piece reads no store.
import type { ComponentChildren, JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { NoticePlace, PermissionNotice } from "@shared/notices/types";
import styles from "./PermissionNotices.module.css";

export const PermissionNotices = ({
  notices,
  place,
  action,
}: {
  notices: readonly PermissionNotice[];
  place: NoticePlace;
  // What each of them asks to do.
  action?: ComponentChildren;
}): JSX.Element | null => {
  const shown = notices.filter((notice) => notice.place === place);
  if (shown.length === 0) return null;
  return (
    <div class={styles.notices}>
      {shown.map(({ id, text, when }) => (
        <Notice key={id} tone="urgent" icon="triangle-alert" class={styles.notice} action={action}>
          {text}
          <span class={styles.when}>{when}</span>
        </Notice>
      ))}
    </div>
  );
};
