// CU-17 RF-EM-03
import type { JSX } from "preact";
import { FeedbackList } from "./FeedbackList";
import { KindSegmented, StateChips } from "./FeedbackFilters";
import { ReportPage } from "./ReportPage";
import styles from "./ReportPage.module.css";

// The phone: the kind across, the states under it, the list; a report opens in its page.
export const FeedbackPhone = (): JSX.Element => (
  <div class={styles.stack}>
    <KindSegmented isBlock />
    <StateChips />
    <FeedbackList />
    <ReportPage />
  </div>
);
