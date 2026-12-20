// ADR-0047 §9 RF-US-21: the notices by permission of one place of Administración, newest first, each with when.
import type { JSX } from "preact";
import { Notice } from "@lib/ui/index";
import type { NoticePlace } from "@shared/notices/types";
import { useAdmin } from "../useAdmin";
import styles from "./PermissionNotices.module.css";

export const PermissionNotices = ({ place }: { place: NoticePlace }): JSX.Element | null => {
  const notices = useAdmin().notices.filter((notice) => notice.place === place);
  if (notices.length === 0) return null;
  return (
    <div class={styles.notices}>
      {notices.map(({ id, text, when }) => (
        <Notice key={id} tone="urgent" icon="triangle-alert" class={styles.notice}>
          {text}
          <span class={styles.when}>{when}</span>
        </Notice>
      ))}
    </div>
  );
};
