// CU-27 RF-VP-01 RF-VP-06
import type { ComponentChildren, JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import type { SupplierList } from "@shared/lists/types";
import styles from "./SheetLink.module.css";

export interface SheetLinkProps {
  list: SupplierList;
  children: ComponentChildren;
}

// The sheet's name opens it inside the app; with nothing to open, it is only its name.
export const SheetLink = ({ list: { sheetId }, children }: SheetLinkProps): JSX.Element => {
  const navigate = useNavigate();
  if (sheetId === undefined) return <span class={styles.lines}>{children}</span>;
  return (
    <button
      type="button"
      class={`${styles.lines} ${styles.link}`}
      data-mark-main
      data-tip="Ver la planilla"
      data-more="Ver la planilla"
      onClick={() => navigate(`/lists/sheet/${encodeURIComponent(sheetId)}`)}
    >
      {children}
    </button>
  );
};
